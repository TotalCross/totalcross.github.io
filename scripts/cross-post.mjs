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
import { createDistributionPlan, verifyCanonicalDeployment, verifyMediumPublication } from "./cross-post/plan.mjs";
import { createPublicationPackage, writePublicationPackage } from "./cross-post/package.mjs";

export function argumentsFrom(argv) {
  const options = {
    destination: "dev",
    intent: "draft",
    trigger: "automatic",
    dryRun: true,
    editorialApproved: false,
  };
  let modeSeen;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--dry-run" || argument === "--live") {
      if (modeSeen) throw new Error("Use only one of --dry-run or --live");
      modeSeen = argument;
      options.dryRun = argument === "--dry-run";
    } else if (argument === "--editorial-approved") options.editorialApproved = true;
    else if (["--article", "--destination", "--intent", "--trigger", "--output-dir", "--result-file", "--record-url"].includes(argument)) {
      const value = argv[++index];
      if (!value || value.startsWith("--")) throw new Error(`${argument} requires a value`);
      const key = argument.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      options[key] = value;
    } else throw new Error(`Unknown argument: ${argument}`);
  }
  if (!options.article) throw new Error("--article is required");
  if (!["dev", "medium"].includes(options.destination)) throw new Error("--destination must be dev or medium");
  if (!["draft", "publish"].includes(options.intent)) throw new Error("--intent must be draft or publish");
  if (!["automatic", "manual"].includes(options.trigger)) throw new Error("--trigger must be automatic or manual");
  if (options.intent === "publish" && !options.dryRun && !options.editorialApproved) {
    throw new Error("Live publication requires --editorial-approved after human editorial review");
  }
  if (options.recordUrl && (options.destination !== "medium" || options.intent !== "publish")) {
    throw new Error("--record-url is supported only for a Medium publish record");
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
  return String(value ?? "").replace(/\s+/g, " ").slice(0, 500);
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
    });
    result = baseResult(article, options, plan);
    if (options.outputDir && plan.status !== "skipped") {
      const publicationPackage = createPublicationPackage(article, plan, options);
      result.packageFiles = writePublicationPackage(options.outputDir, publicationPackage);
    }

    if (plan.status === "skipped") {
      result.reason = plan.reason;
    } else if (options.recordUrl) {
      if (article.draft) throw new Error("A draft source cannot record an external publication");
      await verifyCanonicalDeployment(article.canonicalUrl);
      result.articleUrl = await verifyMediumPublication(options.recordUrl, article.canonicalUrl);
      result.status = "published";
      result.operation = "verify-manual-publication";
      result.recorded = true;
    } else if (!options.dryRun) {
      if (article.draft) throw new Error("A draft source cannot be distributed before canonical deployment");
      await verifyCanonicalDeployment(article.canonicalUrl);
      if (options.destination === "medium") {
        result.status = "manual_required";
        result.instructions = plan.instructions;
        result.publicationUrl = plan.publicationUrl;
      } else {
        const response = await upsertDev(plan.payload, {
          apiKey: process.env.DEVTO_API_KEY,
          expectedUsername: process.env.DEVTO_AUTHOR_USERNAME,
        });
        result.operation = response.operation;
        result.targetAuthor = response.author;
        result.articleIdOnPlatform = response.article?.id ?? null;
        result.articleUrl = articleUrlFromDev(response.article);
        result.status = response.article?.published === true ? "published" : "draft_created";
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
