/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { articleMarkdown } from "./content.mjs";

export function createPublicationPackage(article, plan, options) {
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
    destination: options.destination,
    intent: options.intent,
    tags: article.tags,
  };
  const metadata = options.destination === "dev"
    ? {
        ...common,
        platform: "DEV Community / Forem",
        targetAuthor: process.env.DEVTO_AUTHOR_USERNAME || null,
        organizationId: process.env.DEVTO_ORGANIZATION_ID || null,
        payload: plan.payload,
        instructions: "Review the body and metadata, then create or update the DEV draft after the canonical article is deployed. Confirm the configured API key belongs to targetAuthor.",
      }
    : {
        ...common,
        platform: "Medium",
        publicationUrl: plan.publicationUrl,
        importUrl: plan.importUrl,
        instructions: plan.instructions,
      };
  return { markdown: articleMarkdown(article), metadata };
}

export function writePublicationPackage(directory, publicationPackage) {
  const outputDirectory = resolve(directory);
  mkdirSync(outputDirectory, { recursive: true });
  writeFileSync(join(outputDirectory, "article.md"), publicationPackage.markdown, "utf8");
  writeFileSync(join(outputDirectory, "metadata.json"), `${JSON.stringify(publicationPackage.metadata, null, 2)}\n`, "utf8");
  return ["article.md", "metadata.json"];
}
