/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  parseVersionOrTag,
  validateArchivePaths,
  validateJavadocTree,
  validateReleaseEntries,
  verifyExistingVersion,
} from "./prepare-javadocs.mjs";
import { javadocReleases } from "./javadoc-releases.mjs";

function withJavadocFixture(run) {
  const root = mkdtempSync(path.join(os.tmpdir(), "totalcross-javadoc-test-"));
  try {
    mkdirSync(path.join(root, "totalcross/ui"), { recursive: true });
    mkdirSync(path.join(root, "api"), { recursive: true });
    writeFileSync(path.join(root, "index.html"), '<a href="totalcross/ui/package-summary.html">Package</a>');
    writeFileSync(path.join(root, "overview-summary.html"), "Overview");
    writeFileSync(path.join(root, "api/index.html"), "API");
    writeFileSync(path.join(root, "totalcross/ui/package-summary.html"), '<a href="../ui/MainWindow.html">Class</a>');
    writeFileSync(path.join(root, "totalcross/ui/MainWindow.html"), '<a href="Container.html#initUI()">Method</a>');
    writeFileSync(path.join(root, "totalcross/ui/Container.html"), '<a id="initUI()">Method</a> <a href="../../api/">API</a>');
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("accepts stable SDK versions and canonical tags", () => {
  assert.deepEqual(parseVersionOrTag("7.3.0"), { version: "7.3.0", tag: "v7.3.0" });
  assert.deepEqual(parseVersionOrTag("v7.3.0"), { version: "7.3.0", tag: "v7.3.0" });
  assert.throws(() => parseVersionOrTag("v7.3.0-rc1"), /stable SDK version or tag/);
});

test("checks pinned release records and rejects duplicate versions", () => {
  assert.deepEqual(validateReleaseEntries(javadocReleases).map(({ version }) => version), [
    "7.2.0", "7.2.1", "7.2.2", "7.3.0",
  ]);
  assert.throws(() => validateReleaseEntries([javadocReleases[0], javadocReleases[0]]), /Duplicate Javadoc version/);
});

test("rejects archive paths that can escape the documentation root", () => {
  assert.doesNotThrow(() => validateArchivePaths(["index.html", "totalcross/ui/MainWindow.html"]));
  assert.throws(() => validateArchivePaths(["../outside.html"]), /Unsafe path/);
  assert.throws(() => validateArchivePaths(["C:\\outside.html"]), /Unsafe path/);
});

test("validates representative pages, method anchors, and local links", () => {
  withJavadocFixture((root) => {
    const report = validateJavadocTree(root);
    assert.equal(report.representativePages.length, 4);
    assert.ok(report.localLinksChecked >= 3);
  });
});

test("rejects missing method anchors and broken local links", () => {
  withJavadocFixture((root) => {
    writeFileSync(path.join(root, "totalcross/ui/Container.html"), '<a href="missing.html">Broken</a>');
    assert.throws(() => validateJavadocTree(root), /missing the initUI\(\) method anchor/);
    writeFileSync(path.join(root, "totalcross/ui/Container.html"), '<a id="initUI()">Method</a> <a href="missing.html">Broken</a>');
    assert.throws(() => validateJavadocTree(root), /broken local links/);
  });
});

test("allows an identical version and refuses historical provenance changes", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "totalcross-javadoc-provenance-test-"));
  try {
    const target = path.join(root, "7.2.2");
    mkdirSync(target);
    const provenance = {
      sdkVersion: "7.2.2",
      sourceRevision: "a".repeat(40),
      releaseTag: "v7.2.2",
      artifactName: "totalcross-sdk-7.2.2-javadoc.jar",
      artifactUrl: "https://github.com/TotalCross/totalcross/releases/download/v7.2.2/totalcross-sdk-7.2.2-javadoc.jar",
      artifactSha256: "b".repeat(64),
      documentationPath: "/doc/7.2.2/",
    };
    writeFileSync(path.join(target, "provenance.json"), JSON.stringify(provenance));
    assert.equal(verifyExistingVersion(target, provenance), true);
    assert.throws(() => verifyExistingVersion(target, { ...provenance, artifactSha256: "c".repeat(64) }), /provenance changed/);
    assert.throws(() => verifyExistingVersion(root, provenance), /no provenance record/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
