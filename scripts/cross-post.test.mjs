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
import { argumentsFrom } from "./cross-post.mjs";
import { readArticle } from "./cross-post/content.mjs";
import { createDevPayload, upsertDev } from "./cross-post/forem.mjs";
import { createDistributionPlan, verifyMediumPublication } from "./cross-post/plan.mjs";
import { createPublicationPackage } from "./cross-post/package.mjs";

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

test("CLI defaults to dry-run and gates live publication on editorial approval", () => {
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet"]).dryRun, true);
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--live"]).dryRun, false);
  assert.throws(() => argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--intent", "publish", "--live"]), /editorial review/);
  assert.equal(argumentsFrom(["--article", "traffic-control-system-by-tecdet", "--intent", "publish", "--live", "--editorial-approved"]).editorialApproved, true);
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

    const refused = spawnSync(process.execPath, [...args, "--live"], { cwd: root, encoding: "utf8" });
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

test("distribution workflow is manual, dry-run-first, and isolated from Pages", () => {
  const workflow = readFileSync(new URL("../.github/workflows/distribute.yml", import.meta.url), "utf8");
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /dry_run:[\s\S]*default: true/);
  assert.match(workflow, /editorial_approved:[\s\S]*default: false/);
  assert.match(workflow, /args\+=[(]--live[)]/);
  assert.match(workflow, /if: always\(\)[\s\S]*actions\/upload-artifact@[0-9a-f]{40}/);
  assert.match(workflow, /record_url:/);
  assert.doesNotMatch(workflow, /(?:deploy-pages|upload-pages-artifact|\bpush:)/);
});
