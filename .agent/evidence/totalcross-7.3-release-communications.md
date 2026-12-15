<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Evidence: TotalCross 7.3.0 release communications

## Source facts

- SDK source: `TotalCross/totalcross` PR #588, branch
  `release/7.3.0-preparation`; release notes state the release date is pending
  maintainer authorization. The article reflects that candidate and does not
  announce a completed release.
- Version-specific release page, notes, Maven artifact, and Javadoc are held for
  confirmation after SDK publication. The checklist prevents the article from
  going public before those checks.
- Official Medium publication: `https://medium.com/totalcross-community`,
  linked by `https://totalcross.com/community/`.
- Medium official documentation covers [import and canonical assignment](https://help.medium.com/hc/en-us/articles/214550207-Importing-a-post-to-Medium),
  [canonical links](https://help.medium.com/hc/en-us/articles/360033930293-Set-a-canonical-link),
  and [publication submission](https://help.medium.com/hc/en-us/articles/213904978-How-to-submit-a-story-to-a-publication).
- Forem API v1 documentation: `https://developers.forem.com/api/v1`; the
  adapter verifies `/api/users/me`, creates/updates by canonical URL, and
  supports draft metadata including canonical URL, cover image, tags, and an
  optional organization ID.
- `GET https://dev.to/api/organizations/totalcross` returned HTTP 404 on
  2026-12-07. No official DEV organization is identified yet.
- Google Play API 36 and Apple/Xcode deployment-target facts were checked
  against the [Google Play requirements](https://support.google.com/googleplay/android-developer/answer/11926878),
  [Apple submission requirements](https://developer.apple.com/app-store/submitting/),
  and [Xcode system requirements](https://developer.apple.com/xcode/system-requirements/).

## Delivery

- Commit `300ee6cd151f23202a1bf31eee40c2a2f0e5a82b` is pushed to
  `codex/totalcross-7-3-release-communications`. Draft PR
  [#29](https://github.com/TotalCross/totalcross.github.io/pull/29) targets
  `main`; GitHub reports it open and mergeable.
- PR creation and branch push were the only external repository mutations. No
  external publication or SDK release was performed.

## Validation results

- `npm exec --yes --package=node@24 -- npm test` — passed: 27 tests across
  license, cross-post, and dependency-advisory suites.
- `npm exec --yes --package=node@24 -- npm run check` — passed: 58 Astro files,
  zero errors, warnings, or hints.
- `npm exec --yes --package=node@24 -- npm run build` — passed: 18 pages built;
  release article excluded because `draft: true`.
- A temporary local preview build with only the draft flag disabled rendered the
  article at the planned route. Built HTML showed canonical
  `https://totalcross.com/blog/totalcross-7-3-0/`, expected Open Graph title,
  description, cover URL, and publication date. The source was restored to
  `draft: true` before the final build. Desktop and 390px mobile layouts were
  visually checked.
- `npm exec --yes --package=node@24 -- npm run validate` — passed:
  `site-check` reported 14 routes / 20 HTML files / 0 broken local links;
  `content-check` reported the release held and drafts excluded.
- `npm exec --yes --package=node@24 -- npm run license:check:all` — passed:
  188 checked, 188 compliant, 0 issues.
- `npm exec --yes --package=node@24 -- npm run workflow:check` — passed:
  PR artifact ready, Pages workflow ready, legacy publisher absent.
- `npm exec --yes --package=node@24 -- npm run release:check` — passed:
  website package metadata and release tag check ready.
- `npm exec --yes --package=node@24 -- npm run assets:test` — passed: 4 tests.
- `npm exec --yes --package=node@24 -- npm run assets:check` — passed with no
  failures; one pre-existing warning remains for Tecdet's 727,056-byte WebP.
- External 7.3.0 download, versioned notes, Maven artifact, Javadoc, and release
  date remain unverified until publication. No external publication was run.
