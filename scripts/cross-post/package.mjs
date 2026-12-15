/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { articleMarkdown } from "./content.mjs";

export function createPublicationPackage(article, plan, options) {
  const destination = options.destination;
  const channelCopyNames = { substack: "newsletter-edition.md", linkedin: "linkedin-post.md" };
  const copyName = channelCopyNames[destination];
  const campaignRoot = resolve(options.repositoryRoot ?? process.cwd(), "docs/campaigns");
  const copyPath = resolve(campaignRoot, article.id, `${destination}.md`);
  if (copyName && !copyPath.startsWith(`${campaignRoot}${sep}`)) {
    throw new Error("Campaign copy path must stay inside docs/campaigns");
  }
  if (copyName && !existsSync(copyPath)) {
    throw new Error(`Missing ${destination} campaign copy: ${copyPath}`);
  }
  const channelCopy = copyName && existsSync(copyPath) ? readFileSync(copyPath, "utf8") : null;
  const common = {
    schemaVersion: 1,
    license: "CC-BY-4.0",
    articleId: article.id,
    title: article.title,
    subtitle: article.subtitle,
    description: article.description,
    publishDate: article.publishDate,
    canonicalUrl: article.canonicalUrl,
    coverImage: article.coverImage ? new URL(article.coverImage, "https://totalcross.com").href : null,
    destination,
    intent: options.intent,
    tags: article.tags,
  };
  let metadata;
  if (destination === "dev") {
    metadata = {
      ...common,
      platform: "DEV Community / Forem",
      targetAuthor: process.env.DEVTO_AUTHOR_USERNAME || null,
      organizationId: process.env.DEVTO_ORGANIZATION_ID || null,
      payload: plan.payload,
      instructions: plan.instructions,
    };
  } else if (destination === "hashnode") {
    metadata = {
      ...common,
      platform: "Hashnode",
      publicationId: process.env.HASHNODE_PUBLICATION_ID || null,
      publicationUrl: process.env.HASHNODE_PUBLICATION_URL || null,
      payload: plan.payload,
      instructions: plan.instructions,
      publicationRequiresProForApiDrafts: true,
    };
  } else if (destination === "medium") {
    metadata = {
      ...common,
      platform: "Medium",
      publicationUrl: plan.publicationUrl,
      importUrl: plan.importUrl,
      instructions: plan.instructions,
    };
  } else if (destination === "substack") {
    metadata = {
      ...common,
      platform: "Substack",
      publicationType: "one-time newsletter edition",
      recurringCommitment: false,
      copyFile: channelCopy ? copyName : null,
      instructions: plan.instructions,
    };
  } else {
    metadata = {
      ...common,
      platform: "LinkedIn",
      publicationType: "single promotional post",
      imageUrl: common.coverImage,
      copyFile: channelCopy ? copyName : null,
      instructions: plan.instructions,
    };
  }
  return { markdown: articleMarkdown(article), metadata, channelCopy, copyName };
}

export function writePublicationPackage(directory, publicationPackage) {
  const outputDirectory = resolve(directory);
  mkdirSync(outputDirectory, { recursive: true });
  writeFileSync(join(outputDirectory, "article.md"), publicationPackage.markdown, "utf8");
  writeFileSync(join(outputDirectory, "metadata.json"), `${JSON.stringify(publicationPackage.metadata, null, 2)}\n`, "utf8");
  const files = ["article.md", "metadata.json"];
  if (publicationPackage.channelCopy && publicationPackage.copyName) {
    writeFileSync(join(outputDirectory, publicationPackage.copyName), publicationPackage.channelCopy, "utf8");
    files.push(publicationPackage.copyName);
  }
  return files;
}
