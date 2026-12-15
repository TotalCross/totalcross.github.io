<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Prepare the TotalCross 7.3.0 ecosystem launch

This ExecPlan follows `AGENTS.md` and `.agent/PLANS.md`.

## Purpose / Big Picture

Update draft website PR #29 so it distinguishes the independent SDK release from
plugin releases and the later promotional launch. Prepare a broad developer
announcement and reusable publication packages for the official blog, DEV.to,
Medium, Hashnode, a one-off Substack newsletter edition, and LinkedIn. Keep the
campaign held until the actual plugins, compatibility evidence, marketplace
links, screenshots, and documentation exist. The preparation must not edit the
SDK repository, block its release, or publish to any external account.

## Working Set and Resume Protocol

- `.agent/state/totalcross-7.3-ecosystem-campaign.md` is the first read on
  resumption. It records the current slice, PR state, gates, and next action.
- `.agent/evidence/totalcross-7.3-ecosystem-campaign.md` holds official platform
  requirements, focused validation, and the PR update reference.
- `.agent/reports/totalcross-7.3-ecosystem-campaign-editorial.md` is the final
  factual handoff and account/configuration checklist.
- The existing article, distribution guide, and 7.3.0 technical publication
  checklist contain the previous campaign draft. Read them before altering
  content or workflow semantics.
- Platform facts were checked against linked official docs in the evidence file.
  Recheck those sources before enabling a live API or external publication.
- Do not read the SDK worktree or poll SDK/plugin releases. The maintainer says
  the release tracks are separate and non-blocking.

## Progress

- [x] (2026-12-07) Confirmed PR #29 is open, draft, mergeable, and based on the
  current feature branch. Confirmed the current article and distribution
  contracts in the website worktree.
- [x] (2026-12-07) Verified current official publishing methods and requirements
  for Forem, Medium, Hashnode, Substack, and LinkedIn; recorded account and
  plan gates.
- [x] Rewrite the canonical post for ecosystem launch, preserve the cover,
  install explicit plugin placeholders and a release-readiness guard, and prepare
  Substack/LinkedIn adaptations without inventing plugin claims.
- [x] Extend channel flags, independent manual dispatch, dry-run/authorization
  safeguards, API/manual packages, run records, and reusable editorial docs.
- [x] Keep campaign and SDK publication independent, add the post-plugin asset
  and evidence checklist, and make Substack/LinkedIn copy one-off/manual.
- [x] Validate channel packages, content/schema, workflow, build, routes, hold
  guard, and license records without publishing any channel.
- [x] (2026-12-07) Commit and push the reviewable slice, update PR #29's title
  and description, and verify it remains open as a draft. No external channel
  was published.

## Current Architecture and Scope

The Astro article at `src/content/blog/totalcross-7-3-0.md` is the canonical
source; `draft: true` keeps it out of production while the plugin hold remains.
`scripts/cross-post.mjs` has independent per-channel flags and packages for
DEV, Medium, Hashnode, Substack, and LinkedIn. DEV has an authorized Forem
upsert/publish adapter; Hashnode has an authorized canonical-URL draft upsert;
the other destinations use manual instructions and copy. The workflow selects
one destination per dispatch, defaults to `none`, dry-run, and no API-action
authorization. The Pages workflow does not depend on this distribution workflow.

The official TotalCross LinkedIn page is linked from the site; no Hashnode,
Substack, or DEV publishing account has been selected in this repository. The
plugin release inventory, features, compatibility evidence, marketplace links,
screenshots, and documentation are not available in the current worktree and
must remain explicit placeholders.

## Plan of Work

1. **Release sequence and article.** Keep the technical SDK checklist
   independent and non-blocking. Rewrite the existing canonical article with the
   working title supplied by the maintainer, developer benefits, everyday
   workflows, verified platform scope, and a migration summary. Use a visible
   plugin-detail hold. A content guard must fail if the public draft is enabled
   while that hold remains. Keep the current cover and route.
2. **Channel preparation.** Add per-channel opt-outs for DEV, Medium, Hashnode,
   Substack, and LinkedIn. Generate independent long-form packages, a one-time
   newsletter edition, and a concise LinkedIn post with the existing cover.
   Add a Hashnode draft adapter only with explicit PAT/account/publication config,
   Pro-plan/API errors closed safely, and canonical-URL idempotence. Keep Medium,
   Substack, and LinkedIn as manual workflows. DEV retains its verified account
   and canonical-URL upsert.
3. **Governance and durable checklist.** Default workflow destination to `none`,
   dry-run to true, channel-write authorization to false, and editorial approval
   to false. Keep all channel actions independent and manually dispatched. Add a
   post-plugin-release checklist for actual compatibility, capabilities,
   marketplace URLs, install docs, screenshots/demos, and approvals. Document
   one Substack edition with no recurring schedule and the LinkedIn link/image
   handoff.
4. **Review boundary.** Keep the post held and all cross-post flags false. Run
   focused tests/checks and update PR #29 without merging it. Do not call
   publication APIs, create platform drafts, or send a newsletter/social post.

## Surprises & Discoveries

- Hashnode's current official API supports canonical metadata and draft
  create/update, but all write mutations and publication-scoped draft queries
  require a Pro publication. Evidence: the official Hashnode API schema and
  auth notes in `.agent/evidence/totalcross-7.3-ecosystem-campaign.md`.
- Substack's official editor publishes to web and sends email/app inbox by
  default unless that delivery is changed in the publish flow. Evidence: its
  current help page. The campaign must treat subscriber email as an explicit
  one-time publication action.
- LinkedIn's official Posts API can publish organization/member posts, but
  organization posting needs Community Management access, OAuth permission, and
  a page role. No API app or token is configured; the short post and image will
  remain a manual package.
- Astro requires the complete default object for every `crossPost` field even
  though individual fields also have defaults. The schema now spells out the
  five false defaults. The two non-blog channel copy files also need an explicit
  CC-BY mapping in REUSE because they are original editorial copy.

## Decision Log

- Decision: technical SDK publication, documentation updates, plugin releases,
  and ecosystem promotion have separate readiness gates. Rationale: the
  maintainer says promotion must not block SDK distribution and must wait for
  released, compatibility-checked plugins. Date: 2026-12-07.
- Decision: publish only the canonical TotalCross article as primary; use
  canonical metadata for DEV, Medium, and Hashnode where platform methods
  support it. Treat Substack as a distinct newsletter edition and LinkedIn as a
  short link-led adaptation. Date: 2026-12-07.
- Decision: implement Hashnode draft upsert only behind explicit account and
  Pro-plan configuration; keep its publish operation manual. Rationale: the
  official API supports draft writing but access is Pro-gated and no account is
  selected. Date: 2026-12-07.
- Decision: use a manual Substack edition and manual LinkedIn post for now.
  Rationale: Substack's editor controls one-time email delivery; LinkedIn
  publication requires app access and role authorization. Date: 2026-12-07.

## Validation and Acceptance

Use Level 3 at this PR-update boundary. Pass focused cross-post tests, Astro
content checks/build, workflow validation, route/content link validation, and
license checks. The article is intentionally absent from build output while
`draft: true`; verify its source canonical route and cover now, then inspect
rendered canonical/Open Graph data after the plugin hold clears. Verify the
plugin placeholder guard. Do not send HTTP writes to publication APIs or publish any
channel. Do not run SDK builds, release automation, production deployment, or
plugin checks; these are separate owners/phases. Record results in the evidence
file.

## Risks and Open Questions

- The actual plugin names, supported host/IDE versions, features, release dates,
  compatibility range with SDK 7.3.0, marketplace URLs, install steps, screenshots,
  demos, and product documentation remain unknown until release owners provide
  them.
- No Hashnode account, publication ID/URL, Pro status, or PAT is configured.
- No Substack publication, editor/owner access, subscriber audience, or decision
  about email delivery is configured.
- No LinkedIn API app, Community Management API approval, OAuth token, author
  URN, or posting-role confirmation is configured. Manual posting is prepared.
- DEV author/API secret and Medium submission access remain as recorded in the
  prior publication checklist; keep both external channels off until selected.

## Idempotence and Recovery

Every channel is dispatched separately. `none` and dry-run are safe defaults.
DEV and Hashnode API draft writes use canonical-URL upsert; duplicate matching
Hashnode drafts fail for manual resolution. Manual channel results record a
URL/status without pretending to publish. Substack never creates a schedule.
The campaign workflow remains separate from Pages and the SDK release pipeline.
Keep SDK/plugin repositories, credentials, generated site output, and unrelated
local changes untouched. If the PR receives upstream changes, preserve its
current branch and update it normally; never merge it or publish on a channel.

## Outcomes & Retrospective

Implementation and focused validation are complete. Commit `89cd685` is pushed
to PR #29; its title/body describe the campaign and its open draft state was
verified. The campaign is preparation only; the article must remain held until
plugin facts and media are verified.

## Revision Note

Prepared the article, workflow, channel copy, and hold checklist; focused tests,
site validation, and license checks passed. Pushed the campaign slice and
updated PR #29 while leaving it open as a draft. The technical SDK release
remains independent of this campaign.
