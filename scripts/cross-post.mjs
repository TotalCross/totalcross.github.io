#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readArticle } from "./cross-post/content.mjs";
import { upsertDev } from "./cross-post/forem.mjs";
import { upsertHashnodeDraft } from "./cross-post/hashnode.mjs";
import { createDistributionPlan, validateManualPublicationUrl, verifyCanonicalDeployment, verifyMediumPublication } from "./cross-post/plan.mjs";
import { createPublicationPackage, writePublicationPackage } from "./cross-post/package.mjs";

const destinations = ["none", "dev", "medium", "hashnode", "substack", "linkedin"];
const manualDestinations = new Set(["medium", "hashnode", "substack", "linkedin"]);

export function argumentsFrom(argv) {
  const options = {
    destination: "none",
    intent: "draft",
    trigger: "automatic",
    dryRun: true,
    authorizeExternalAction: false,
    editorialApproved: false,
  };
  let modeSeen;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--dry-run" || argument === "--live") {
      if (modeSeen) throw new Error("Use only one of --dry-run or --live");
      modeSeen = argument;
      options.dryRun = argument === "--dry-run";
    } else if (argument === "--authorize-external-action") options.authorizeExternalAction = true;
    else if (argument === "--editorial-approved") options.editorialApproved = true;
    else if (["--article", "--destination", "--intent", "--trigger", "--output-dir", "--result-file", "--record-url"].includes(argument)) {
      const value = argv[++index];
      if (!value || value.startsWith("--")) throw new Error(`${argument} requires a value`);
      const key = argument.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      options[key] = value;
    } else throw new Error(`Unknown argument: ${argument}`);
  }
  if (!options.article) throw new Error("--article is required");
  if (!destinations.includes(options.destination)) throw new Error(`--destination must be one of: ${destinations.join(", ")}`);
  if (!["draft", "publish"].includes(options.intent)) throw new Error("--intent must be draft or publish");
  if (!["automatic", "manual"].includes(options.trigger)) throw new Error("--trigger must be automatic or manual");
  if (options.intent === "publish" && !options.dryRun && !options.editorialApproved) {
    throw new Error("Live publication requires --editorial-approved after human editorial review");
  }
  const apiWriteSelected = options.destination === "dev" || (options.destination === "hashnode" && options.intent === "draft");
  if (!options.dryRun && apiWriteSelected && !options.recordUrl && !options.authorizeExternalAction) {
    throw new Error("A live DEV or Hashnode API write requires --authorize-external-action");
  }
  if (options.recordUrl && (!manualDestinations.has(options.destination) || options.intent !== "publish")) {
    throw new Error("--record-url is supported only for a manual destination with --intent publish");
  }
  return options;
}

function organizationId() {
  const value = process.env.DEVTO_ORGANIZATION_ID?.trim();
  if (!value) return undefined;
  if (!/^\d+$/.test(value) || Number(value) <= 0) throw new Error("DEVTO_ORGANIZATION_ID must be a positive integer");
  return Number(value);
}

function articleUrlFromDev(article) {
  if (typeof article?.url === "string") return article.url;
  if (typeof article?.path === "string") return new URL(article.path, "https://dev.to").href;
  return null;
}

function baseResult(article, options, plan) {
  return {
    schemaVersion: 1,
    articleId: article.id,
    destination: options.destination,
    intent: options.intent,
    canonicalUrl: article.canonicalUrl,
    dryRun: options.dryRun,
    operation: plan.operation ?? null,
    status: plan.status === "skipped" ? "skipped" : "prepared",
    articleUrl: null,
    error: null,
  };
}

function oneLine(value) {
  let line = String(value ?? "").replace(/\s+/g, " ");
  for (const secret of [process.env.DEVTO_API_KEY, process.env.HASHNODE_PAT].filter(Boolean)) {
    line = line.split(secret).join("[redacted]");
  }
  return line.slice(0, 500);
}

function saveResult(result, options) {
  const outputDirectory = options.outputDir ? resolve(options.outputDir) : undefined;
  const resultPath = options.resultFile
    ? resolve(options.resultFile)
    : outputDirectory
      ? join(outputDirectory, "result.json")
      : undefined;
  const completed = { ...result, completedAt: new Date().toISOString() };
  if (resultPath) {
    mkdirSync(dirname(resultPath), { recursive: true });
    writeFileSync(resultPath, `${JSON.stringify(completed, null, 2)}\n`, "utf8");
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      "## External article distribution",
      "",
      `- Article: ${completed.articleId ?? options.article}`,
      `- Destination: ${completed.destination ?? options.destination}`,
      `- Status: ${completed.status}`,
      `- Canonical URL: ${completed.canonicalUrl ?? "unavailable"}`,
      `- Destination URL: ${completed.articleUrl ?? "not available"}`,
    ];
    if (completed.instructions) lines.push(`- Next step: ${oneLine(completed.instructions)}`);
    if (completed.error) lines.push(`- Error: ${oneLine(completed.error)}`);
    if (completed.packageFiles?.length) lines.push(`- Review package: ${completed.packageFiles.join(", ")}`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n\n`, "utf8");
  }
  return completed;
}

function printResult(result) {
  console.log(JSON.stringify({
    articleId: result.articleId,
    destination: result.destination,
    intent: result.intent,
    status: result.status,
    canonicalUrl: result.canonicalUrl,
    articleUrl: result.articleUrl,
    operation: result.operation,
    packageFiles: result.packageFiles,
    publicationUrl: result.publicationUrl,
    instructions: result.instructions,
    verification: result.verification,
    error: result.error,
  }, null, 2));
}

async function main() {
  let options;
  let result;
  try {
    options = argumentsFrom(process.argv.slice(2));
    const article = readArticle(process.cwd(), options.article);
    const orgId = options.destination === "dev" ? organizationId() : undefined;
    const plan = createDistributionPlan(article, {
      destination: options.destination,
      intent: options.intent,
      trigger: options.trigger,
      organizationId: orgId,
      hashnodePublicationId: process.env.HASHNODE_PUBLICATION_ID,
    });
    result = baseResult(article, options, plan);
    if (options.outputDir && plan.status !== "skipped") {
      const publicationPackage = createPublicationPackage(article, plan, { ...options, repositoryRoot: process.cwd() });
      result.packageFiles = writePublicationPackage(options.outputDir, publicationPackage);
    }

    if (plan.status === "skipped") {
      result.reason = plan.reason;
    } else if (options.recordUrl) {
      if (article.draft) throw new Error("A draft source cannot record an external publication");
      await verifyCanonicalDeployment(article.canonicalUrl);
      result.articleUrl = options.destination === "medium"
        ? await verifyMediumPublication(options.recordUrl, article.canonicalUrl)
        : validateManualPublicationUrl(options.recordUrl);
      result.status = "published";
      result.operation = options.destination === "medium" ? "verify-manual-publication" : "record-manual-publication";
      result.verification = options.destination === "medium" ? "canonical-link-verified" : "publisher-provided-url";
      result.recorded = true;
    } else if (!options.dryRun) {
      if (article.draft) throw new Error("A draft source cannot be distributed before canonical deployment");
      await verifyCanonicalDeployment(article.canonicalUrl);
      if (options.destination === "dev") {
        const response = await upsertDev(plan.payload, {
          apiKey: process.env.DEVTO_API_KEY,
          expectedUsername: process.env.DEVTO_AUTHOR_USERNAME,
        });
        result.operation = response.operation;
        result.targetAuthor = response.author;
        result.articleIdOnPlatform = response.article?.id ?? null;
        result.articleUrl = articleUrlFromDev(response.article);
        result.status = response.article?.published === true ? "published" : "draft_created";
      } else if (options.destination === "hashnode" && options.intent === "draft") {
        const response = await upsertHashnodeDraft(article, {
          apiKey: process.env.HASHNODE_PAT,
          expectedUsername: process.env.HASHNODE_EXPECTED_USERNAME,
          publicationId: process.env.HASHNODE_PUBLICATION_ID,
          publicationUrl: process.env.HASHNODE_PUBLICATION_URL,
        });
        result.operation = response.operation;
        result.targetAuthor = response.author;
        result.publicationUrl = response.publication;
        result.articleIdOnPlatform = response.draft.id;
        result.status = "draft_created";
      } else {
        result.status = "manual_required";
        result.instructions = plan.instructions;
        result.publicationUrl = plan.publicationUrl ?? process.env.HASHNODE_PUBLICATION_URL ?? null;
      }
    }

    const completed = saveResult(result, options);
    printResult(completed);
  } catch (error) {
    const failure = {
      schemaVersion: 1,
      articleId: options?.article ?? null,
      destination: options?.destination ?? null,
      intent: options?.intent ?? null,
      canonicalUrl: result?.canonicalUrl ?? null,
      dryRun: options?.dryRun ?? true,
      packageFiles: result?.packageFiles ?? [],
      recorded: false,
      status: "error",
      articleUrl: null,
      error: oneLine(error.message),
    };
    if (options) {
      try {
        const completed = saveResult(failure, options);
        printResult(completed);
      } catch {
        // Preserve the original actionable failure if the result destination is unavailable.
      }
    }
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
