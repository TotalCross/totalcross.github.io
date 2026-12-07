/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { javadocReleases } from "./javadoc-releases.mjs";

const SDK_REPOSITORY = "TotalCross/totalcross";
const JAR_NAME_PREFIX = "totalcross-sdk-";
const REQUIRED_FILES = [
  "index.html",
  "overview-summary.html",
  "totalcross/ui/package-summary.html",
  "totalcross/ui/MainWindow.html",
  "totalcross/ui/Container.html",
];

export function parseVersionOrTag(value) {
  const match = /^(?:v)?(\d+)\.(\d+)\.(\d+)$/.exec(String(value ?? "").trim());
  if (!match) {
    throw new Error(`Expected a stable SDK version or tag such as 7.3.0 or v7.3.0; received ${value}`);
  }
  return {
    version: `${Number(match[1])}.${Number(match[2])}.${Number(match[3])}`,
    tag: `v${Number(match[1])}.${Number(match[2])}.${Number(match[3])}`,
  };
}

function compareVersions(left, right) {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

export function validateReleaseEntries(entries) {
  if (!Array.isArray(entries)) throw new Error("Javadoc release manifest must be an array");

  const seen = new Set();
  const normalized = entries.map((entry) => {
    const parsed = parseVersionOrTag(entry.version);
    if (parsed.version !== entry.version || parsed.tag !== entry.tag) {
      throw new Error(`Manifest entry ${entry.version} must use its canonical v-prefixed tag`);
    }
    if (seen.has(entry.version)) throw new Error(`Duplicate Javadoc version ${entry.version}`);
    seen.add(entry.version);
    if (!/^[a-f0-9]{40}$/.test(entry.sourceRevision ?? "")) {
      throw new Error(`Manifest entry ${entry.version} needs a full source revision`);
    }
    if (entry.artifactName !== `${JAR_NAME_PREFIX}${entry.version}-javadoc.jar`) {
      throw new Error(`Manifest entry ${entry.version} has an unexpected artifact name`);
    }
    if (!/^https:\/\/github\.com\/TotalCross\/totalcross\/releases\/download\//.test(entry.artifactUrl ?? "")) {
      throw new Error(`Manifest entry ${entry.version} must use its GitHub Release asset URL`);
    }
    if (!/^[a-f0-9]{64}$/.test(entry.sha256 ?? "")) {
      throw new Error(`Manifest entry ${entry.version} needs a pinned SHA-256 digest`);
    }
    return { ...entry };
  });

  return normalized.sort((left, right) => compareVersions(left.version, right.version));
}

export function validateArchivePaths(paths) {
  for (const entry of paths) {
    const normalized = entry.replaceAll("\\", "/");
    if (
      normalized.startsWith("/") ||
      /^[A-Za-z]:/.test(normalized) ||
      normalized.split("/").includes("..")
    ) {
      throw new Error(`Unsafe path in Javadoc archive: ${entry}`);
    }
  }
}

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(file) : [file];
  });
}

function decodeHtmlAttribute(value) {
  return value.replaceAll("&amp;", "&").replaceAll("&#39;", "'").replaceAll("&quot;", '"');
}

export function validateJavadocTree(root) {
  const missing = REQUIRED_FILES.filter((file) => !existsSync(path.join(root, file)));
  if (missing.length) throw new Error(`Javadoc archive is missing required pages: ${missing.join(", ")}`);

  const containerPage = readFileSync(path.join(root, "totalcross/ui/Container.html"), "utf8");
  if (!/(?:id|name)=["']initUI\(\)["']/.test(containerPage)) {
    throw new Error("Javadoc page totalcross/ui/Container.html is missing the initUI() method anchor");
  }

  const broken = [];
  let localLinksChecked = 0;
  const htmlFiles = listFiles(root).filter((file) => file.endsWith(".html"));
  for (const htmlFile of htmlFiles) {
    const html = readFileSync(htmlFile, "utf8");
    for (const match of html.matchAll(/\b(?:href|src)\s*=\s*(["'])(.*?)\1/gi)) {
      const raw = decodeHtmlAttribute(match[2]).trim();
      const firstPathSegment = raw.split(/[/?#]/, 1)[0];
      if (
        !raw ||
        /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(raw) ||
        (firstPathSegment !== raw && /^[a-z\d.-]+\.[a-z]{2,}$/i.test(firstPathSegment))
      ) continue;
      const relative = raw.split(/[?#]/, 1)[0];
      if (!relative) continue;

      let decoded;
      try {
        decoded = decodeURIComponent(relative);
      } catch {
        broken.push(`${path.relative(root, htmlFile)}: invalid URL encoding in ${raw}`);
        continue;
      }

      const target = path.resolve(path.dirname(htmlFile), decoded);
      if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
        broken.push(`${path.relative(root, htmlFile)}: link escapes Javadoc root: ${raw}`);
        continue;
      }
      const targetFile = existsSync(target) && lstatSync(target).isDirectory()
        ? path.join(target, "index.html")
        : target;
      localLinksChecked += 1;
      if (!existsSync(targetFile)) broken.push(`${path.relative(root, htmlFile)}: missing ${raw}`);
    }
  }

  if (broken.length) {
    throw new Error(`Javadoc contains broken local links (${broken.length}): ${broken.slice(0, 12).join("; ")}`);
  }

  return {
    htmlFileCount: htmlFiles.length,
    localLinksChecked,
    representativePages: [
      "index.html",
      "totalcross/ui/package-summary.html",
      "totalcross/ui/MainWindow.html",
      "totalcross/ui/Container.html#initUI()",
    ],
  };
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

async function requestJson(url, fetchImpl, token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "TotalCross-Javadoc-Publisher",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetchImpl(url, { headers });
  if (!response.ok) throw new Error(`GitHub API request failed (${response.status}) for ${url}`);
  return response.json();
}

async function requestBuffer(url, fetchImpl, maxBytes = 100 * 1024 * 1024) {
  const response = await fetchImpl(url, { headers: { "User-Agent": "TotalCross-Javadoc-Publisher" } });
  if (!response.ok) throw new Error(`Javadoc asset download failed (${response.status}) for ${url}`);
  const size = Number(response.headers.get("content-length") ?? 0);
  if (size > maxBytes) throw new Error(`Javadoc asset exceeds the ${maxBytes} byte safety limit`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > maxBytes) throw new Error(`Javadoc asset exceeds the ${maxBytes} byte safety limit`);
  return buffer;
}

async function resolvePublishedRelease(value, fetchImpl = fetch, token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN) {
  const { version, tag } = parseVersionOrTag(value);
  const release = await requestJson(
    `https://api.github.com/repos/${SDK_REPOSITORY}/releases/tags/${encodeURIComponent(tag)}`,
    fetchImpl,
    token,
  );
  if (release.tag_name !== tag || release.draft || release.prerelease || !release.published_at) {
    throw new Error(`SDK tag ${tag} is not a published stable GitHub Release`);
  }

  const artifactName = `${JAR_NAME_PREFIX}${version}-javadoc.jar`;
  const asset = release.assets?.find((candidate) => candidate.name === artifactName);
  const digestMatch = /^sha256:([a-f0-9]{64})$/.exec(asset?.digest ?? "");
  if (!asset || !digestMatch) {
    throw new Error(`Release ${tag} must include ${artifactName} with a GitHub SHA-256 digest`);
  }

  const commit = await requestJson(
    `https://api.github.com/repos/${SDK_REPOSITORY}/commits/${encodeURIComponent(tag)}`,
    fetchImpl,
    token,
  );
  if (!/^[a-f0-9]{40}$/.test(commit.sha ?? "")) {
    throw new Error(`GitHub did not resolve ${tag} to a full source revision`);
  }

  const artifactUrl = asset.browser_download_url;
  if (typeof artifactUrl !== "string" || !artifactUrl.startsWith("https://github.com/TotalCross/totalcross/releases/download/")) {
    throw new Error(`Release ${tag} has an unexpected Javadoc asset URL`);
  }
  const buffer = await requestBuffer(artifactUrl, fetchImpl);
  const actualDigest = sha256(buffer);
  if (actualDigest !== digestMatch[1]) {
    throw new Error(`Javadoc asset digest mismatch for ${tag}: expected ${digestMatch[1]}, received ${actualDigest}`);
  }

  return {
    entry: {
      version,
      tag,
      sourceRevision: commit.sha,
      artifactName,
      artifactUrl,
      sha256: actualDigest,
    },
    buffer,
  };
}

function sameRelease(left, right) {
  return ["version", "tag", "sourceRevision", "artifactName", "artifactUrl", "sha256"]
    .every((key) => left[key] === right[key]);
}

export function verifyExistingVersion(target, expectedProvenance) {
  if (!existsSync(target)) return false;

  const provenanceFile = path.join(target, "provenance.json");
  if (!existsSync(provenanceFile)) {
    throw new Error(`Refusing to overwrite ${target}: existing output has no provenance record`);
  }
  const existing = JSON.parse(readFileSync(provenanceFile, "utf8"));
  const changed = Object.entries(expectedProvenance)
    .filter(([key, value]) => existing[key] !== value)
    .map(([key]) => key);
  if (changed.length) {
    throw new Error(`Refusing to overwrite historical Javadoc version ${expectedProvenance.sdkVersion}: provenance changed (${changed.join(", ")})`);
  }
  return true;
}

function validateZipAndExtract(buffer, destination) {
  const archive = path.join(destination, "javadoc.jar");
  const extracted = path.join(destination, "html");
  writeFileSync(archive, buffer);
  const names = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
  validateArchivePaths(names);
  mkdirSync(extracted);
  execFileSync("unzip", ["-q", archive, "-d", extracted]);
  return extracted;
}

function writeRedirectPage(file, title, target) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta http-equiv="refresh" content="0; url=${target}"><link rel="canonical" href="${target}"></head><body><p><a href="${target}">Open ${title}</a></p></body></html>\n`,
  );
}

function parseArguments(argv) {
  const options = { dist: "dist", versionOrTag: null, report: null, requireListedVersion: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--help" || value === "-h") options.help = true;
    else if (value === "--dist") options.dist = argv[++index];
    else if (value === "--version-or-tag") options.versionOrTag = argv[++index];
    else if (value === "--report") options.report = argv[++index];
    else if (value === "--require-listed-version") options.requireListedVersion = true;
    else throw new Error(`Unknown argument: ${value}`);
  }
  return options;
}

function usage() {
  return [
    "Usage: node scripts/prepare-javadocs.mjs [options]",
    "  --dist <path>                  Pages output directory (default: dist)",
    "  --version-or-tag <version>     Also validate a published version or v-prefixed tag",
    "  --require-listed-version       Refuse deployment unless the version is pinned in the source manifest",
    "  --report <path>                Write the machine-readable publication report",
  ].join("\n");
}

export async function prepareJavadocs({
  dist = "dist",
  versionOrTag = null,
  reportPath = null,
  requireListedVersion = false,
  fetchImpl = fetch,
  token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN,
  manifestEntries = javadocReleases,
}) {
  let entries = validateReleaseEntries(manifestEntries);
  let requestedEntry = null;
  let requestedBuffer = null;
  let manifestUpdateRequired = false;

  if (versionOrTag) {
    const parsed = parseVersionOrTag(versionOrTag);
    const resolved = await resolvePublishedRelease(versionOrTag, fetchImpl, token);
    requestedEntry = resolved.entry;
    requestedBuffer = resolved.buffer;
    const listed = entries.find((entry) => entry.version === parsed.version);
    if (listed && !sameRelease(listed, requestedEntry)) {
      throw new Error(`Published Javadoc ${parsed.version} does not match its pinned manifest entry`);
    }
    if (!listed && requireListedVersion) {
      throw new Error(`Javadoc ${parsed.version} is not pinned in scripts/javadoc-releases.mjs; review and merge a manifest update first`);
    }
    if (!listed) {
      manifestUpdateRequired = true;
      entries = validateReleaseEntries([...entries, requestedEntry]);
    }
  } else if (requireListedVersion) {
    throw new Error("A release version or tag is required for a publishing run");
  }

  const distDirectory = path.resolve(dist);
  const docDirectory = path.join(distDirectory, "doc");
  mkdirSync(docDirectory, { recursive: true });
  const reportedVersions = [];

  for (const entry of entries) {
    const target = path.join(docDirectory, entry.version);
    let archiveBuffer = entry.version === requestedEntry?.version ? requestedBuffer : null;
    if (!archiveBuffer) archiveBuffer = await requestBuffer(entry.artifactUrl, fetchImpl);
    const actualDigest = sha256(archiveBuffer);
    if (actualDigest !== entry.sha256) {
      throw new Error(`Javadoc asset digest mismatch for ${entry.version}: expected ${entry.sha256}, received ${actualDigest}`);
    }

    const provenance = {
      sdkVersion: entry.version,
      sourceRevision: entry.sourceRevision,
      releaseTag: entry.tag,
      artifactName: entry.artifactName,
      artifactUrl: entry.artifactUrl,
      artifactSha256: entry.sha256,
      documentationPath: `/doc/${entry.version}/`,
    };

    if (!verifyExistingVersion(target, provenance)) {
      const temporary = mkdtempSync(path.join(docDirectory, `.tmp-${entry.version}-`));
      try {
        const extracted = validateZipAndExtract(archiveBuffer, temporary);
        const validation = validateJavadocTree(extracted);
        writeFileSync(path.join(extracted, "provenance.json"), `${JSON.stringify(provenance, null, 2)}\n`);
        renameSync(extracted, target);
        reportedVersions.push({ ...provenance, ...validation });
      } finally {
        rmSync(temporary, { recursive: true, force: true });
      }
    }

    if (!reportedVersions.some((report) => report.sdkVersion === entry.version)) {
      const validation = validateJavadocTree(target);
      reportedVersions.push({ ...provenance, ...validation });
    }
  }

  const existingVersionDirectories = readdirSync(docDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d+\.\d+\.\d+$/.test(entry.name))
    .map((entry) => entry.name);
  const expectedVersions = new Set(entries.map((entry) => entry.version));
  const unmanifested = existingVersionDirectories.filter((version) => !expectedVersions.has(version));
  if (unmanifested.length) {
    throw new Error(`Refusing to discard unmanifested historical Javadocs: ${unmanifested.join(", ")}`);
  }

  const latest = entries.at(-1);
  if (latest) {
    writeRedirectPage(path.join(docDirectory, "latest", "index.html"),
      `TotalCross SDK ${latest.version} API`, `../${latest.version}/`);
    writeRedirectPage(path.join(docDirectory, "index.html"),
      `TotalCross SDK ${latest.version} API`, "latest/");
  }

  const publicManifest = {
    schemaVersion: 1,
    latestVersion: latest?.version ?? null,
    versions: entries.map((entry) => ({
      sdkVersion: entry.version,
      releaseTag: entry.tag,
      sourceRevision: entry.sourceRevision,
      artifactName: entry.artifactName,
      artifactUrl: entry.artifactUrl,
      artifactSha256: entry.sha256,
      documentationPath: `/doc/${entry.version}/`,
    })),
  };
  if (entries.length) {
    writeFileSync(path.join(docDirectory, "manifest.json"), `${JSON.stringify(publicManifest, null, 2)}\n`);
  }

  const report = {
    status: manifestUpdateRequired ? "ready-for-manifest-review" : "validated",
    requested: requestedEntry,
    manifestUpdateRequired,
    proposedManifestEntry: manifestUpdateRequired ? requestedEntry : null,
    latestVersion: latest?.version ?? null,
    versions: reportedVersions.sort((left, right) => compareVersions(left.sdkVersion, right.sdkVersion)),
    generatedOutput: `/doc/`,
  };
  if (reportPath) {
    mkdirSync(path.dirname(path.resolve(reportPath)), { recursive: true });
    writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  }

  const summary = [
    `Javadocs: ${report.status}`,
    `versions=${entries.map((entry) => entry.version).join(",") || "none"}`,
    `latest=${report.latestVersion ?? "none"}`,
    `validatedPages=${reportedVersions.reduce((count, version) => count + version.representativePages.length, 0)}`,
    `manifestUpdateRequired=${manifestUpdateRequired}`,
  ].join("; ");
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const markdown = [
      "## Javadoc publication validation",
      "",
      `- Result: ${report.status}`,
      `- Versions prepared: ${entries.map((entry) => entry.version).join(", ") || "none"}`,
      `- Latest version: ${report.latestVersion ?? "none"}`,
      `- Representative pages validated: ${reportedVersions.reduce((count, version) => count + version.representativePages.length, 0)}`,
      `- Manifest update required: ${manifestUpdateRequired}`,
      manifestUpdateRequired ? "- Review `proposedManifestEntry` in the report and append it to `scripts/javadoc-releases.mjs` before publishing." : "",
      "",
    ].filter(Boolean).join("\n");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
  }
  return report;
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }
  await prepareJavadocs({
    dist: options.dist,
    versionOrTag: options.versionOrTag,
    reportPath: options.report,
    requireListedVersion: options.requireListedVersion,
  });
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  main().catch((error) => {
    console.error(`javadocs: ${error.message}`);
    process.exitCode = 1;
  });
}
