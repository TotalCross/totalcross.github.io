<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Editorial handoff: TotalCross 7.3.0

Website implementation is in draft [PR #29](https://github.com/TotalCross/totalcross.github.io/pull/29), open against `main` and reported mergeable. It is attached to the Codex task.

## Release authorization

The canonical announcement is prepared at `src/content/blog/totalcross-7-3-0.md`.
It remains `draft: true`; `2026-12-07` is a placeholder publication date and
both external-channel flags remain disabled. The release preparation PR #588
is still a draft and its release notes say the final date awaits maintainer
authorization. This work does not publish the SDK or announce a completed
release.

The planned canonical route is
`https://totalcross.com/blog/totalcross-7-3-0/`. The cover image and social
metadata render correctly in the temporary preview. The release download,
versioned notes, Maven coordinate, and Javadoc URLs must be opened and confirmed
after the SDK publication; the article checklist records that gate.

## Editorial scope

The English post covers Java 17 class-file/compiler output (including Java 8
lambdas and method references) while explicitly limiting claims about the Java
SE 17 runtime and APIs; density-independent UI defaults and migration to
`LayoutUnit.PIXEL`; the image pipeline, documented fixture backing sizes, and
hardware-specific performance results; Windows SDL2/Skia and native macOS
deployment; Android API 24 minimum and API 36 target; iOS speech recognition
and the distinction between configured iOS 13 deployment target and validated
runtime/App Store ranges; runtime diagnostics/configuration, SDK packaging, and
migration steps. Known `CONSTANT_Dynamic`, indexed-PNG, GC/shutdown/context, and
experimental TCIR/JIT/AOT limitations remain explicit.

## Distribution status

- **DEV Community:** publication-ready Markdown and Forem metadata are saved in
  `.agent/evidence/totalcross-7.3-release-communications/dev/`. No official
  TotalCross DEV account or organization was verifiable publicly. A maintainer
  must configure the intended author and API key. Live writes verify
  `/api/users/me`, look up exact `canonical_url` matches, and require an
  explicit editorial approval flag for publication.
- **Medium:** publication-ready Markdown and instructions are saved in
  `.agent/evidence/totalcross-7.3-release-communications/medium/`. The intended
  publication is TotalCross Community. Import, canonical-link review, story
  submission, and editor publication remain manual. A record-only workflow can
  verify the final story URL and canonical link after publication.
- No external account was modified; no publication API or submission was run.

## Validation

All commands used Node 24 through `npm exec --yes --package=node@24`.
`npm test`, `npm run check`, `npm run build`, `npm run validate`,
`npm run license:check:all`, `npm run workflow:check`, `npm run release:check`,
`npm run assets:test`, and `npm run assets:check` passed. `validate` reported
zero broken local links and excluded the held release draft. Astro diagnostics
reported zero errors, warnings, or hints. The local preview was inspected at
default desktop and 390px mobile widths. The asset budget reports one existing
warning for `_astro/tecdet.QmDPkX0T_ZyWY3o.webp` (727,056 bytes); it is unrelated
to this change.

## Before making the announcement public

1. Confirm SDK publication and maintainer approval.
2. Replace the placeholder date; verify the release page, final package,
   release notes, Maven artifact, Javadoc, and all article links.
3. Set `draft: false` only after those checks. Keep external-channel flags off
   unless a maintainer separately schedules the destination.
4. Select and verify the official DEV author or organization before configuring
   repository variables and the `DEVTO_API_KEY` secret.
5. Follow Medium's import and canonical-link workflow, then request publication
   editorial review.

## References

- [TotalCross 7.3.0 release-preparation PR #588](https://github.com/TotalCross/totalcross/pull/588)
- [TotalCross Community](https://totalcross.com/community/) and its [Medium publication](https://medium.com/totalcross-community)
- [Medium import](https://help.medium.com/hc/en-us/articles/214550207-Importing-a-post-to-Medium), [canonical links](https://help.medium.com/hc/en-us/articles/360033930293-Set-a-canonical-link), and [publication submissions](https://help.medium.com/hc/en-us/articles/213904978-How-to-submit-a-story-to-a-publication)
- [Forem API v1](https://developers.forem.com/api/v1)
- [Google Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Apple submission requirements](https://developer.apple.com/app-store/submitting/) and [Xcode system requirements](https://developer.apple.com/xcode/system-requirements/)
