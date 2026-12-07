/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import { createDevPayload } from "./forem.mjs";

export function destinationEnabled(article, destination, trigger) {
  return trigger === "manual" || article.crossPost[destination] === true;
}

export function createDistributionPlan(article, { destination, intent, trigger, organizationId }) {
  if (!destinationEnabled(article, destination, trigger)) {
    return { status: "skipped", destination, reason: `${destination} cross-post metadata is disabled` };
  }
  if (destination === "dev") {
    return {
      status: "planned",
      destination,
      operation: "upsert-by-canonical-url",
      lookup: "/api/articles/me/all?per_page=1000&page=<n>",
      payload: createDevPayload(article, intent, { organizationId }),
      expectedAuthor: process.env.DEVTO_AUTHOR_USERNAME || null,
    };
  }
  return {
    status: "planned",
    destination,
    operation: "manual-import",
    intent,
    canonicalUrl: article.canonicalUrl,
    importUrl: "https://medium.com/p/import",
    publicationUrl: "https://medium.com/totalcross-community",
    instructions: "Import the canonical URL in Medium, review the imported story and canonical link, then submit it to the TotalCross Community publication for editor review. Keep it unpublished until the maintainer approves publication. If import fails, use the exported Markdown and set the canonical link manually.",
  };
}

export function canonicalLink(html) {
  const tag = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i)?.[0];
  return tag?.match(/\bhref=["']([^"']+)["']/i)?.[1] ?? null;
}

export async function verifyCanonicalDeployment(canonicalUrl, fetchImpl = fetch) {
  const response = await fetchImpl(canonicalUrl, { redirect: "follow", signal: AbortSignal.timeout(15000) });
  const html = await response.text();
  if (!response.ok) throw new Error(`Canonical deployment returned ${response.status}: ${canonicalUrl}`);
  if (canonicalLink(html) !== canonicalUrl) {
    throw new Error(`Canonical deployment metadata was not found: ${canonicalUrl}`);
  }
}

export async function verifyMediumPublication(articleUrl, canonicalUrl, fetchImpl = fetch) {
  let url;
  try {
    url = new URL(articleUrl);
  } catch {
    throw new Error("Medium publication URL must be an absolute URL");
  }
  if (url.protocol !== "https:" || url.hostname !== "medium.com" || !url.pathname.startsWith("/totalcross-community/")) {
    throw new Error("Medium URL must belong to the official TotalCross Community publication");
  }
  url.search = "";
  url.hash = "";
  const response = await fetchImpl(url.href, { redirect: "follow", signal: AbortSignal.timeout(15000) });
  const html = await response.text();
  if (!response.ok) throw new Error(`Medium publication returned ${response.status}: ${url.href}`);
  if (canonicalLink(html) !== canonicalUrl) {
    throw new Error(`Medium canonical link does not point to the official article: ${url.href}`);
  }
  return url.href;
}
