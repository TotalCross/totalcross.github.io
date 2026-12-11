<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Active state: TotalCross 7.3.0 release communications

- Milestone: complete; review PR is open and held as a draft.
- Repository: `TotalCross/totalcross.github.io`, branch
  `codex/totalcross-7-3-release-communications`.
- Functional commit: `300ee6cd151f23202a1bf31eee40c2a2f0e5a82b`.
- Pull request: [#29](https://github.com/TotalCross/totalcross.github.io/pull/29),
  open as draft against `main`; GitHub reports it mergeable. PR is attached to
  this task.
- Release status: SDK preparation PR #588 remains draft; its final release date
  awaits maintainer authorization. The article stays `draft: true`, dated
  2026-12-07 as a documented placeholder, with both cross-post flags off.
- Account status: no public official DEV organization was found under
  `totalcross`; live DEV writes require a maintainer-selected
  `DEVTO_AUTHOR_USERNAME` and an API key matching `/api/users/me`.
- Medium status: `TotalCross Community` is the official publication; import,
  canonical verification, submission, and editorial publication remain manual.
- Completed checks: Node 24 `npm test`, `npm run check`, `npm run build`,
  `npm run validate`, `npm run license:check:all`, `npm run workflow:check`,
  `npm run release:check`, `npm run assets:test`, and `npm run assets:check` all
  passed. Asset validation retains one pre-existing warning for the Tecdet WebP
  at 727,056 bytes. The browser preview rendered at default desktop and 390px
  mobile widths; canonical URL and Open Graph metadata were inspected in built
  HTML.
- Deferred: verify the final release download, versioned notes, Maven artifact,
  and Javadoc only after SDK publication; verify those external URLs and replace
  the placeholder date before opening the article to public traffic.
- No Medium/DEV publication, SDK edit, tag, or artifact publication was made.
- Resume protocol: read this state first, then the publication checklist when
  the SDK release is authorized; revalidate versioned links and date before
  changing the draft status.
