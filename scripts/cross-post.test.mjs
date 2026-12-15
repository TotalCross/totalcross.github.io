/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { campaignHoldErrors } from "./campaign-guard.mjs";
import { argumentsFrom } from "./cross-post.mjs";
import { readArticle } from "./cross-post/content.mjs";
import { createDevPayload, upsertDev } from "./cross-post/forem.mjs";
import { createHashnodePayload, upsertHashnodeDraft } from "./cross-post/hashnode.mjs";
import { createDistributionPlan, validateManualPublicationUrl, verifyMediumPublication } from "./cross-post/plan.mjs";
import { createPublicationPackage, writePublicationPackage } from "./cross-post/package.mjs";

const root = new URL("../", import.meta.url).pathname;
const fixture = readArticle(root, "drafts/content-system-fixture");
const tecdet = readArticle(root, "traffic-control-system-by-tecdet");

function jsonResponse(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });
}

test("default article metadata produces no automatic external write", () => {
  assert.deepEqual(createDistributionPlan(tecdet, { destination: "dev", intent: "publish", trigger: "automatic" }), {
    status: "skipped",
    destination: "dev",
    reason: "dev cross-post metadata is disabled",
  });
});

test("no selected destination is a skipped safe default", () => {
  assert.deepEqual(createDistributionPlan(tecdet, { destination: "none", intent: "draft", trigger: "manual" }), {
    status: "skipped",
    destination: "none",
    reason: "No external destination was selected",
  });
});

test("7.3.0 campaign source keeps the canonical route, cover, and every channel opt-out", () => {
  const launchArticle = readArticle(root, "totalcross-7-3-0");
  assert.equal(launchArticle.canonicalUrl, "https://totalcross.com/blog/totalcross-7-3-0/");
  assert.equal(launchArticle.coverImage, "/images/blog/totalcross-7-3-0-cover.png");
  assert.equal(launchArticle.draft, true);
  assert.deepEqual(launchArticle.crossPost, {
    dev: false,
    medium: false,
    hashnode: false,
    substack: false,
    linkedin: false,
  });
});

test("website campaign guard blocks public output while plugin hold remains", () => {
  assert.deepEqual(campaignHoldErrors("---\ndraft: true\n---\n<!-- PLUGIN_LAUNCH_HOLD -->"), []);
  assert.deepEqual(campaignHoldErrors("---\ndraft: false\n---\n<!-- PLUGIN_LAUNCH_HOLD -->"), [
    "7.3.0 article cannot become public while the plugin campaign hold remains",
  ]);
  assert.deepEqual(campaignHoldErrors("---\ndraft: false\n---\nApproved release copy."), []);
});

test("opted-in fixture creates the expected DEV draft payload", () => {
  const plan = createDistributionPlan(fixture, { destination: "dev", intent: "draft", trigger: "automatic" });
  assert.equal(plan.status, "planned");
  assert.equal(plan.operation, "upsert-by-canonical-url");
  assert.equal(plan.payload.article.canonical_url, "https://totalcross.com/blog/content-system-fixture/");
  assert.equal(plan.payload.article.published, false);
  assert.equal(plan.payload.article.tags, "tooling,astro");
  assert.equal(plan.payload.article.organization_id, null);
  assert.doesNotMatch(plan.payload.article.body_markdown, /SPDX-/);
});

test("CLI defaults to no destination and dry-run and requires separate live-write authorization", () => {
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet"]).dryRun, true);
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet"]).destination, "none");
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet"]).authorizeExternalAction, false);
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--live"]).dryRun, false);
  assert.throws(() => argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--intent", "publish", "--live"]), /editorial review/);
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--intent", "publish", "--live", "--editorial-approved"]).editorialApproved, true);
  assert.throws(() => argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--destination", "hashnode", "--live"]), /authorize-external-action/);
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--destination", "hashnode", "--live", "--authorize-external-action"]).authorizeExternalAction, true);
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--destination", "hashnode", "--intent", "publish", "--live", "--editorial-approved"]).dryRun, false);
});

test("CLI review package records dry-run status and preflight failures without network writes", () => {
  const directory = mkdtempSync(join(tmpdir(), "totalcross-distribution-"));
  const cli = new URL("./cross-post.mjs", import.meta.url).pathname;
  const args = [cli, "--article", "drafts/content-system-fixture", "--destination", "dev", "--intent", "draft", "--trigger", "manual", "--output-dir", directory];
  try {
    const prepared = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
    assert.equal(prepared.status, 0, prepared.stderr);
    const result = JSON.parse(readFileSync(join(directory, "result.json"), "utf8"));
    assert.equal(result.status, "prepared");
    assert.deepEqual(result.packageFiles, ["article.md", "metadata.json"]);
    const metadata = JSON.parse(readFileSync(join(directory, "metadata.json"), "utf8"));
    assert.equal(metadata.license, "CC-BY-4.0");
    assert.equal(metadata.payload.article.canonical_url, fixture.canonicalUrl);

    const refused = spawnSync(process.execPath, [...args, "--live", "--authorize-external-action"], { cwd: root, encoding: "utf8" });
    assert.equal(refused.status, 1);
    const failure = JSON.parse(readFileSync(join(directory, "result.json"), "utf8"));
    assert.equal(failure.status, "error");
    assert.match(failure.error, /draft source/);
    assert.deepEqual(failure.packageFiles, ["article.md", "metadata.json"]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("DEV upsert creates when canonical state is absent", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push([url, options]);
    if (url.endsWith("/api/users/me")) return jsonResponse({ username: "totalcross" });
    if (url.includes("/api/articles/me/all")) return jsonResponse([]);
    return jsonResponse({ id: 7, url: "https://dev.to/totalcross/release-1" }, 201);
  };
  const result = await upsertDev(createDevPayload(fixture, "draft"), { apiKey: "test", expectedUsername: "totalcross", fetchImpl });
  assert.equal(result.operation, "create");
  assert.equal(result.author, "totalcross");
  assert.equal(calls[2][1].method, "POST");
});

test("DEV upsert updates the canonical match instead of duplicating it", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push([url, options]);
    if (url.endsWith("/api/users/me")) return jsonResponse({ username: "totalcross" });
    return options.method === "PUT"
      ? jsonResponse({ id: 42 })
      : jsonResponse([{ id: 42, canonical_url: fixture.canonicalUrl }]);
  };
  const result = await upsertDev(createDevPayload(fixture, "publish"), { apiKey: "test", expectedUsername: "totalcross", fetchImpl });
  assert.equal(result.operation, "update");
  assert.match(calls[2][0], /\/api\/articles\/42$/);
  assert.equal(calls[2][1].method, "PUT");
});

test("DEV rejects a mismatched API identity before looking up or writing articles", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push([url, options]);
    return jsonResponse({ username: "personal-account" });
  };
  await assert.rejects(
    upsertDev(createDevPayload(fixture, "draft"), { apiKey: "test", expectedUsername: "totalcross", fetchImpl }),
    /expected totalcross/,
  );
  assert.equal(calls.length, 1);
  assert.match(calls[0][0], /\/api\/users\/me$/);
});

test("Hashnode payload carries canonical metadata, tags, and the existing cover", () => {
  const article = { ...fixture, coverImage: "/images/blog/content-system-fixture.png" };
  const payload = createHashnodePayload(article, "507f1f77bcf86cd799439011");
  assert.equal(payload.publicationId, "507f1f77bcf86cd799439011");
  assert.equal(payload.originalArticleURL, fixture.canonicalUrl);
  assert.equal(payload.tags[0].slug, "tooling");
  assert.equal(payload.coverImageOptions.coverImageURL, "https://totalcross.com/images/blog/content-system-fixture.png");
});

test("Hashnode draft upsert verifies account/publication and creates by canonical URL", async () => {
  const calls = [];
  const publicationId = "507f1f77bcf86cd799439011";
  const publicationUrl = "https://totalcross.hashnode.dev";
  const fetchImpl = async (url, options = {}) => {
    const request = JSON.parse(options.body);
    calls.push({ url, options, request });
    if (request.query.includes("CurrentHashnodeUser")) return jsonResponse({ data: { me: { username: "totalcross" } } });
    if (request.query.includes("VerifyHashnodePublication")) {
      return jsonResponse({ data: { publication: { id: publicationId, url: publicationUrl, title: "TotalCross" } } });
    }
    if (request.query.includes("HashnodeDrafts")) {
      return jsonResponse({ data: { publication: { drafts: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } } } });
    }
    return jsonResponse({ data: { createDraft: { draft: { id: "draft-1", title: fixture.title, canonicalUrl: fixture.canonicalUrl } } } });
  };
  const result = await upsertHashnodeDraft(fixture, {
    apiKey: "test-pat",
    expectedUsername: "totalcross",
    publicationId,
    publicationUrl,
    fetchImpl,
  });
  assert.equal(result.operation, "create");
  assert.equal(result.author, "totalcross");
  assert.equal(result.draft.canonicalUrl, fixture.canonicalUrl);
  assert.equal(calls.length, 4);
  assert.equal(calls[0].options.headers.authorization, "Bearer test-pat");
  assert.equal(calls[0].options.headers["x-hashnode-client"], "totalcross-site-cross-post");
  assert.match(calls[3].request.query, /createDraft/);
  assert.doesNotMatch(calls[3].request.query, /publishDraft/);
});

test("Hashnode canonical match is updated once and ambiguous matches fail closed", async () => {
  const publicationId = "507f1f77bcf86cd799439011";
  const publicationUrl = "https://totalcross.hashnode.dev/";
  let updateInput;
  const fetchImpl = async (url, options = {}) => {
    const request = JSON.parse(options.body);
    if (request.query.includes("CurrentHashnodeUser")) return jsonResponse({ data: { me: { username: "totalcross" } } });
    if (request.query.includes("VerifyHashnodePublication")) return jsonResponse({ data: { publication: { id: publicationId, url: publicationUrl, title: "TotalCross" } } });
    if (request.query.includes("HashnodeDrafts")) return jsonResponse({ data: { publication: { drafts: {
      edges: [{ node: { id: "draft-1", canonicalUrl: fixture.canonicalUrl } }],
      pageInfo: { hasNextPage: false, endCursor: null },
    } } } });
    updateInput = request.variables.input;
    return jsonResponse({ data: { updateDraft: { draft: { id: "draft-1", canonicalUrl: fixture.canonicalUrl } } } });
  };
  const result = await upsertHashnodeDraft(fixture, {
    apiKey: "test-pat",
    expectedUsername: "totalcross",
    publicationId,
    publicationUrl,
    fetchImpl,
  });
  assert.equal(result.operation, "update");
  assert.equal(updateInput.draftId, "draft-1");
  assert.equal("publicationId" in updateInput, false);

  const duplicateFetch = async (_url, options = {}) => {
    const request = JSON.parse(options.body);
    if (request.query.includes("CurrentHashnodeUser")) return jsonResponse({ data: { me: { username: "totalcross" } } });
    if (request.query.includes("VerifyHashnodePublication")) return jsonResponse({ data: { publication: { id: publicationId, url: publicationUrl, title: "TotalCross" } } });
    return jsonResponse({ data: { publication: { drafts: {
      edges: ["draft-1", "draft-2"].map((id) => ({ node: { id, canonicalUrl: fixture.canonicalUrl } })),
      pageInfo: { hasNextPage: false, endCursor: null },
    } } } });
  };
  await assert.rejects(upsertHashnodeDraft(fixture, {
    apiKey: "test-pat", expectedUsername: "totalcross", publicationId, publicationUrl, fetchImpl: duplicateFetch,
  }), /resolve duplicates manually/);
});

test("Hashnode Pro-plan write rejection is surfaced without retry", async () => {
  let calls = 0;
  const publicationId = "507f1f77bcf86cd799439011";
  const publicationUrl = "https://totalcross.hashnode.dev";
  const fetchImpl = async (_url, options = {}) => {
    calls += 1;
    const request = JSON.parse(options.body);
    if (request.query.includes("CurrentHashnodeUser")) return jsonResponse({ data: { me: { username: "totalcross" } } });
    if (request.query.includes("VerifyHashnodePublication")) return jsonResponse({ data: { publication: { id: publicationId, url: publicationUrl, title: "TotalCross" } } });
    if (request.query.includes("HashnodeDrafts")) return jsonResponse({ data: { publication: { drafts: { edges: [], pageInfo: { hasNextPage: false } } } } });
    return jsonResponse({ errors: [{ message: "Publication does not have an active Pro plan." }] });
  };
  await assert.rejects(upsertHashnodeDraft(fixture, {
    apiKey: "test-pat", expectedUsername: "totalcross", publicationId, publicationUrl, fetchImpl,
  }), /requires an active Pro plan/);
  assert.equal(calls, 4);
});

test("Hashnode publish intent stays manual and never selects a publish mutation", () => {
  const plan = createDistributionPlan(fixture, { destination: "hashnode", intent: "publish", trigger: "manual" });
  assert.equal(plan.operation, "manual-publish");
  assert.match(plan.instructions, /does not create, update, or publish/);
});

test("Medium preparation is manual and contains no unsupported API call", () => {
  const plan = createDistributionPlan(tecdet, { destination: "medium", intent: "draft", trigger: "manual" });
  assert.equal(plan.operation, "manual-import");
  assert.equal(plan.canonicalUrl, tecdet.canonicalUrl);
  assert.equal(plan.publicationUrl, "https://medium.com/totalcross-community");
  assert.equal(JSON.stringify(plan).includes("api.medium.com"), false);
  const prepared = createPublicationPackage(tecdet, plan, { destination: "medium", intent: "draft" });
  assert.match(prepared.markdown, /^# Traffic control system by Tecdet/m);
  assert.equal(prepared.metadata.canonicalUrl, tecdet.canonicalUrl);
});

test("Medium publication record requires the official publication and canonical link", async () => {
  const articleUrl = "https://medium.com/totalcross-community/release-1";
  const fetchImpl = async () => new Response(`<link rel="canonical" href="${tecdet.canonicalUrl}">`, { status: 200 });
  assert.equal(await verifyMediumPublication(articleUrl, tecdet.canonicalUrl, fetchImpl), articleUrl);
  await assert.rejects(verifyMediumPublication("https://medium.com/other/release-1", tecdet.canonicalUrl, fetchImpl), /official TotalCross Community/);
});

test("channel-specific campaign packages include one-off copy and current cover/link metadata", () => {
  const launchArticle = readArticle(root, "totalcross-7-3-0");
  const substackPlan = createDistributionPlan(launchArticle, { destination: "substack", intent: "draft", trigger: "manual" });
  const substack = createPublicationPackage(launchArticle, substackPlan, { destination: "substack", intent: "draft", repositoryRoot: root });
  assert.equal(substack.metadata.publicationType, "one-time newsletter edition");
  assert.equal(substack.metadata.recurringCommitment, false);
  assert.match(substack.channelCopy, /one-time launch newsletter edition/);
  assert.match(substack.channelCopy, /PLUGIN_LAUNCH_HOLD/);

  const linkedinPlan = createDistributionPlan(launchArticle, { destination: "linkedin", intent: "draft", trigger: "manual" });
  const linkedin = createPublicationPackage(launchArticle, linkedinPlan, { destination: "linkedin", intent: "draft", repositoryRoot: root });
  assert.equal(linkedin.metadata.imageUrl, "https://totalcross.com/images/blog/totalcross-7-3-0-cover.png");
  assert.match(linkedin.channelCopy, /totalcross-7-3-0/);
  assert.match(linkedin.channelCopy, /PLUGIN_LAUNCH_HOLD/);
  assert.equal(validateManualPublicationUrl("https://example.com/post"), "https://example.com/post");
  assert.throws(() => validateManualPublicationUrl("http://example.com/post"), /HTTPS/);

  const directory = mkdtempSync(join(tmpdir(), "totalcross-newsletter-"));
  try {
    assert.deepEqual(writePublicationPackage(directory, substack), ["article.md", "metadata.json", "newsletter-edition.md"]);
    assert.match(readFileSync(join(directory, "newsletter-edition.md"), "utf8"), /one-time launch newsletter edition/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("distribution workflow is manual, defaults to no destination and dry-run, and is isolated from Pages", () => {
  const workflow = readFileSync(new URL("../.github/workflows/distribute.yml", import.meta.url), "utf8");
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /destination:[\s\S]*default: none/);
  for (const channel of ["none", "dev", "medium", "hashnode", "substack", "linkedin"]) assert.match(workflow, new RegExp(`- ${channel}\\n`));
  assert.match(workflow, /dry_run:[\s\S]*default: true/);
  assert.match(workflow, /authorize_external_action:[\s\S]*default: false/);
  assert.match(workflow, /editorial_approved:[\s\S]*default: false/);
  assert.match(workflow, /args\+=[(]--live[)]/);
  assert.match(workflow, /args\+=[(]--authorize-external-action[)]/);
  assert.match(workflow, /HASHNODE_PAT:/);
  assert.match(workflow, /inputs\.authorize_external_action && !inputs\.dry_run && secrets\.HASHNODE_PAT/);
  assert.match(workflow, /if: always\(\)[\s\S]*actions\/upload-artifact@[0-9a-f]{40}/);
  assert.match(workflow, /record_url:/);
  assert.doesNotMatch(workflow, /(?:deploy-pages|upload-pages-artifact|\bpush:)/);
});
