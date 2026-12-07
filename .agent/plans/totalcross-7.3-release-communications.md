<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Prepare TotalCross 7.3.0 release communications

This ExecPlan follows `AGENTS.md` and `.agent/PLANS.md`.

## Purpose / Big Picture

Prepare a reviewable English 7.3.0 announcement in the official Astro blog and
make the existing DEV/Medium distribution path reliable for this and later
releases. Until maintainers publish the SDK and approve the communication, the
article stays a draft and all external distribution stays dry-run or manual.

## Working Set and Resume Protocol

- `.agent/state/totalcross-7.3-release-communications.md` is the first read on
  resumption. It records the active slice, outstanding release facts, and next
  command.
- `.agent/evidence/totalcross-7.3-release-communications.md` records compact
  validation results and external-document references; search it when preparing
  the final handoff.
- `.agent/reports/totalcross-7.3-release-communications-editorial.md` is the
  final factual handoff and is updated at milestone completion.
- The authoritative SDK material is `CHANGELOG.md` and
  `docs/releases/7.3.0.md` on `TotalCross/totalcross` branch
  `release/7.3.0-preparation`. Re-read those files before claims or links change.
  PR #588 is a draft candidate whose notes still say its date awaits final
  approval; it does not authorize publishing the article.
- Website contracts are in `src/content.config.ts`, `src/layouts/BlogArticle.astro`,
  `scripts/cross-post/`, `scripts/cross-post.mjs`, and
  `.github/workflows/distribute.yml`. Read the active implementation before
  changing CLI or workflow behavior.

## Progress

- [x] (2026-12-07) Read the release brief, site policy, current publisher, and
  authoritative 7.3.0 notes. Identified Medium Community; no public TotalCross
  Forem organization is linked or resolvable under `totalcross`.
- [x] (2026-12-07) Author a draft-only official post, connect supported cover
  metadata to its route and social cards, and prepare per-channel handoff
  instructions.
- [x] (2026-12-07) Harden distribution defaults, account checks, result records,
  and the manual publication gate; preserve canonical-URL idempotence for DEV.
- [x] (2026-12-07) Validate the article, build, workflow, metadata, assets, and
  desktop/mobile preview. The release article remains excluded from production.
- [x] (2026-12-07) Commit and push the validated website change; create draft
  PR [#29](https://github.com/TotalCross/totalcross.github.io/pull/29) against
  `main`. Do not publish the article or either external copy.

## Current Architecture and Scope

Blog Markdown is schema-checked by `src/content.config.ts`; `draft: true` keeps
an article out of the production routes. `BlogArticle.astro` owns article HTML
and SEO metadata. The dynamic article route now passes through the existing
cover field, supporting both optimized `ImageMetadata` and public image paths
for the cover and social card.

`scripts/cross-post.mjs` dispatches to a DEV v1 adapter or a manual Medium plan.
The CLI defaults to dry-run; live DEV writes verify the configured author and
upsert drafts/published articles by `canonical_url`. Medium stays manual and
can record a URL after verifying the official publication and canonical link.
The separate workflow saves its review package and sanitized run result as an
artifact, without becoming a Pages dependency.

Only the website repository may change. Do not edit the SDK or PR #588, create
SDK tags/artifacts, turn the article live, or call publication APIs in this task.

## Plan of Work

1. **Canonical article.** Add a draft article at
   `src/content/blog/totalcross-7-3-0.md`, with the release-date placeholder,
   verified migration notes, bounded benchmark claims, limitations, expected
   release/Javadoc destinations, and cover art. Connect the existing
   `coverImage` field to page and social metadata without changing unrelated
   routes. Add a publication checklist that says when placeholders may be
   resolved and who approves release.
2. **Distribution path.** Make CLI default dry-run and require explicit live
   mode. Require a configured expected DEV author and verify `/api/users/me`
   before any write. Require an explicit editorial approval flag before
   `intent=publish`. Preserve draft creation and canonical-URL upsert. Emit a
   sanitized result record containing destination, status, URL, and error, and
   retain it as a workflow artifact/summary. Keep Medium manual: import the
   canonical article, verify its canonical link, submit it to TotalCross
   Community, and record its eventual URL.
3. **Review boundary.** Run the site content, licensing, workflow, Astro,
   asset, route, link, and metadata checks. Keep unresolved SDK links and the
   final release date visibly listed in the publication checklist. Push the
   website branch and prepare a PR only after validation; the PR does not
   authorize release or external article publication.

## Surprises & Discoveries

- Observation: PR #588 remains a draft and the versioned notes say final release
  approval/date are pending. Evidence: the public PR and its release-note file.
- Observation: the normal blog route currently drops the schema's cover-image
  field. Evidence: `src/pages/blog/[...id].astro` and
  `src/layouts/BlogArticle.astro`.
- Observation: the official community page links to Medium but has no DEV link;
  the public Forem organization lookup for `totalcross` returns 404. Evidence:
  `https://totalcross.com/community/` and
  `https://dev.to/api/organizations/totalcross`.

## Decision Log

- Decision: keep the 7.3.0 blog source `draft: true` and set its date to a
  clearly documented placeholder until publication is authorized. Rationale:
  technical readiness and Maven staging do not establish release authorization.
  Date: 2026-12-07.
- Decision: verify the configured DEV account and keep organization identity
  unset until a maintainer confirms the intended account. Rationale: public
  evidence does not identify an official DEV profile or organization. Date:
  2026-12-07.
- Decision: preserve Medium as a manual import/submission path. Rationale:
  current official Medium docs support import and canonical links, while its
  workflow requires an editor for publication review; a new deprecated API
  token is unnecessary. Date: 2026-12-07.

## Validation and Acceptance

Level 3 website checks passed: article/schema and distribution tests, full
license validation, workflow and release checks, Astro diagnostics/build,
generated-asset budgets, route/content checks, canonical/Open Graph metadata,
and desktop/mobile rendering. Local link validation reports zero broken links.
The asset checker retains one unrelated existing Tecdet warning. The release
download, versioned notes, Maven artifact, and Javadoc links remain pending SDK
publication and are listed in the checklist. Do not run production deployment
or external publication as validation.

## Risks and Open Questions

- The 7.3.0 release date and final SDK download, Maven Central, release-notes,
  and Javadoc URLs must be confirmed after release authorization.
- The official DEV author or organization is unknown. Live writes must fail
  unless the configured API key resolves to the expected maintainer-approved
  handle. A DEV draft cannot be created until the canonical article is live.
- Medium import and publication submission require an account that can submit
  to the official publication; editors may request changes or decline it.
- The existing system cannot automatically verify or deduplicate a Medium
  import. The checklist must require an exact-canonical search before retry.

## Idempotence and Recovery

Dry-run is the CLI default. A live DEV retry searches all authenticated drafts
and published posts by the canonical URL and updates the match. It never logs
the API key. The workflow runs independently of Pages, stores a result artifact
even after failures, and must not make site deployment depend on distribution.
Medium retries require a manual search for an existing canonical import; update
that story instead of importing a duplicate. Keep pre-existing local changes
and generated outputs untouched.

## Outcomes & Retrospective

The draft announcement, cover, Medium/DEV review packages, independent
distribution workflow, publication checklist, and editorial handoff are
prepared. The final SDK date and versioned release destinations are pending
maintainer authorization. Draft PR
[#29](https://github.com/TotalCross/totalcross.github.io/pull/29) is open against
`main` and reports mergeable. No external article or SDK release was published.

## Revision Note

2026-12-07. Completed the held article, reusable distribution safeguards,
validation, and draft PR. The plan treats the release announcement as
preparation only because PR #588 does not authorize publication.
