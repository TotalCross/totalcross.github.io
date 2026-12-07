<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Active state: TotalCross 7.3.0 release communications

- Milestone: article, publishing safeguards, and validation are ready; PR not yet
  created.
- Branch: `codex/totalcross-7-3-release-communications` in the website repo.
- Last logical commit: none.
- Active paths: the release article and cover; blog cover metadata handling;
  cross-post CLI/adapters/tests; distribution workflow; publication checklist;
  ExecPlan, evidence, and report files.
- Next action: commit the reviewed 27-file staged change, push the feature branch,
  create and attach a draft PR against `main`, then record its URL here and in
  the report. The staged diff check has passed.
- Release status: PR #588 remains a draft candidate; its release date is pending
  maintainer authorization. The article stays `draft: true`, dated 2026-12-07
  as a documented placeholder, with both cross-post flags off.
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
- Never publish to Medium or DEV from this task. Do not edit the SDK or PR #588,
  create SDK tags, or publish SDK artifacts.
- Resume protocol: read this state first, then the active plan's validation and
  open-question sections; inspect scoped status and diff before changing files.
