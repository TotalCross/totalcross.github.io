/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import { createDevPayload } from "./forem.mjs";
import { createHashnodePayload } from "./hashnode.mjs";

const channels = new Set(["dev", "medium", "hashnode", "substack", "linkedin"]);

export function destinationEnabled(article, destination, trigger) {
  if (destination === "none") return false;
  if (!channels.has(destination)) return false;
  return trigger === "manual" || article.crossPost?.[destination] === true;
}

export function createDistributionPlan(article, { destination, intent, trigger, organizationId, hashnodePublicationId }) {
  if (destination === "none") {
    return { status: "skipped", destination, reason: "No external destination was selected" };
  }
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
      instructions: "Review the draft after the canonical TotalCross article is live. A separate authorized run may publish it after editorial approval.",
    };
  }

  if (destination === "hashnode") {
    const isDraft = intent === "draft";
    return {
      status: "planned",
      destination,
      operation: isDraft ? "upsert-draft-by-canonical-url" : "manual-publish",
      publicationId: hashnodePublicationId || null,
      payload: createHashnodePayload(article, hashnodePublicationId),
      instructions: isDraft
        ? "The API path creates or updates a Hashnode draft only. Publish the reviewed draft manually after editorial approval."
        : "Review the existing canonical-URL draft in Hashnode and publish it manually only after editorial approval. This run does not create, update, or publish a Hashnode draft.",
    };
  }

  const manualPlans = {
    medium: {
      operation: "manual-import",
      importUrl: "https://medium.com/p/import",
      publicationUrl: "https://medium.com/totalcross-community",
      instructions: "Import the deployed TotalCross URL in Medium, review the imported story and canonical link, then submit it to the TotalCross Community publication for editor review. Keep it unpublished until the maintainer approves publication. If import fails, use the exported Markdown and set the canonical link manually.",
    },
    substack: {
      operation: "manual-one-time-newsletter",
      instructions: "Create one launch-edition draft from newsletter-edition.md. Confirm the publication, audience, comments, and whether email/app delivery is enabled. Send only after separate maintainer approval; do not schedule or create a recurring newsletter.",
    },
    linkedin: {
      operation: "manual-social-post",
      instructions: "Create one concise post from linkedin-post.md, attach the prepared TotalCross cover image, and link the official article. Confirm the intended personal or organization identity and publish only after separate maintainer approval.",
    },
  };

  return {
    status: "planned",
    destination,
    intent,
    canonicalUrl: article.canonicalUrl,
    ...manualPlans[destination],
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

export function validateManualPublicationUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Publication URL must be an absolute HTTPS URL");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Publication URL must be an absolute HTTPS URL without credentials");
  }
  return url.href;
}
