<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Evidence: TotalCross 7.3.0 ecosystem campaign

## Current PR state

- PR #29 in `TotalCross/totalcross.github.io`: open, draft, mergeable; title
  updated to `Prepare TotalCross 7.3.0 ecosystem launch`. Campaign commit
  `89cd685` was pushed to the existing head branch and the description now
  records the independent release sequence, channel safeguards, and validation.
- Worktree clean at the beginning of this slice. No SDK/plugin repo was opened or
  changed.

## Implementation and validation

- Recast the existing article as a developer-oriented ecosystem announcement
  while preserving `/blog/totalcross-7-3-0/` and the existing TotalCross cover.
  It remains `draft: true`, all five channel flags are false, and the plugin hold
  marker is present.
- Added a tested campaign guard, default-off distribution selection, explicit
  API-write authorization, DEV/Hashnode draft paths, and manual Medium/Substack/
  LinkedIn preparation. Hashnode publishing remains manual.
- Added a one-time Substack edition, concise LinkedIn post, post-plugin
  compatibility/assets checklist, account setup documentation, and release
  sequence handoff.
- Validated with Node v24.11.1. Final `npm test`: 11 license tests, 19
  cross-post tests, and 6 dependency-advisory tests passed. The mocked Hashnode
  tests made no network calls.
- `npm run check`: Astro reported 0 errors and 0 warnings. `npm run build`
  passed. `npm run validate`: site check found 14 routes / 20 HTML files / 0
  broken references; content check confirmed drafts excluded and release held.
- `npm run workflow:check`, `npm run release:check`, `npm run license:check`
  (24/24 compliant), `npm run license:check:all` (202/202 compliant), and
  `git diff --check` passed.
- Logs are under `/tmp/totalcross-73-campaign-*-final*.log` and
  `/tmp/totalcross-73-campaign-{build,validate}.log`.
- The campaign page is intentionally excluded from the built site while held,
  so rendered canonical/Open Graph tags for this article are not available yet.
  Source route, title, cover, and opt-outs are covered by the content/package
  checks; inspect the rendered metadata after plugin evidence clears the hold.
- A focused license check initially required an explicit CC-BY REUSE mapping for
  the new editorial channel-copy files; the mapping was added and the final
  focused/full checks pass. The first Astro check also caught an incomplete
  `crossPost` default object; all five defaults are now explicit.

## Official platform methods reviewed on 2026-12-07

- Forem API v1 documents article creation with `published`, `canonical_url`,
  `main_image`, up to four tags, and optional organization ID:
  `https://developers.forem.com/api/v1`. Existing DEV identity check and
  canonical-URL upsert are retained.
- Medium's official import tool is web-only and automatically sets the source
  canonical URL:
  `https://help.medium.com/hc/en-us/articles/214550207-Importing-a-post-to-Medium`.
  Authors can set canonical links manually:
  `https://help.medium.com/hc/en-us/articles/360033930293-Set-a-canonical-link`.
  Publication submissions are human/editor reviewed:
  `https://help.medium.com/hc/en-us/articles/213904978-How-to-submit-a-story-to-a-publication`.
- Hashnode's official API schema supports `createDraft`, `updateDraft`,
  `originalArticleURL`, `coverImageOptions`, and draft canonical metadata. The
  current documented endpoint is `https://gql-beta.hashnode.com`; all write
  mutations and publication-scoped draft access require a Pro publication.
  PATs are powerful credentials and must not be logged or committed:
  `https://github.com/Hashnode/gql-skill/blob/main/skills/gql-api/SKILL.md`,
  `https://raw.githubusercontent.com/Hashnode/gql-skill/main/skills/gql-api/references/schema.graphql`,
  `https://raw.githubusercontent.com/Hashnode/gql-skill/main/skills/gql-api/references/auth-and-roles.md`.
  Hashnode's editor supports an “original article” canonical link and recommends
  a 1200x630 cover image:
  `https://github.com/Hashnode/support/blob/main/docs/write-an-article.md`.
- Substack's official editor creates draft posts and lets the publisher select
  audience, comments, email/app delivery, and publish time. Web+email/app send
  is on by default; publishing an email can't be resent:
  `https://support.substack.com/hc/en-us/articles/360037831771-How-do-I-publish-a-new-post-on-Substack`.
  Use a single edition and no scheduled/recurring setup.
- LinkedIn's official Posts API supports text, image, video, document, and
  article content. Organization posts require Community Management access, the
  `w_organization_social` permission, and an allowed organization role; member
  posts require `w_member_social`. The API requires version headers, and current
  docs warn the 202601 marketing version sunsets 2027-01-15:
  `https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api?view=li-lms-2026-01`.
  API product access/permissions are documented at
  `https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access?view=li-lms-2026-03`.
  No app/token is configured, so prepare a manual short post and use the existing
  brand cover without inventing plugin imagery.

## PR handoff

- `git diff --cached --check` passed before commit. Commit `89cd685` pushed to
  `codex/totalcross-7-3-release-communications` and PR #29 metadata updated.
- PR #29 remains open, draft, and mergeable. It was not merged; no channel was
  published and no external account write was made.
