<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Optional article distribution

TotalCross.com is the canonical publisher. External distribution runs separately
from the Pages build, so destination credentials or failures cannot block or roll
back the website. The CLI defaults to dry-run and never publishes without an
explicit live mode and, for publication, a human editorial approval flag.

## Prepare review packages

Run the CLI with an article ID and destination. Dry-run is the default; the command
writes a plain Markdown copy and destination metadata when `--output-dir` is set.

```sh
npm run cross-post -- --article totalcross-7-3-0 --destination dev \
  --intent draft --trigger manual --output-dir /tmp/totalcross-dev-draft

npm run cross-post -- --article totalcross-7-3-0 --destination medium \
  --intent draft --trigger manual --output-dir /tmp/totalcross-medium-draft
```

Each package contains `article.md` and `metadata.json`. The Medium metadata names
the official **TotalCross Community** publication and provides the canonical URL
and import instructions. The DEV metadata contains the Forem API v1 draft payload,
including `canonical_url`, tags, and the cover image when present. No credential is
written to either package.

The manual `Distribute canonical article` workflow uploads the same package plus a
`result.json` record as a 90-day artifact. Its workflow summary records destination,
canonical URL, status, resulting article URL, and any error. A workflow run never
depends on Pages deployment.

## DEV Community / Forem

The adapter uses the current [Forem API v1](https://developers.forem.com/api/v1)
for `published`, `canonical_url`, `main_image`, tags, and optional organization
ownership. Before any live write, it calls `/api/users/me` and verifies that the
API key belongs to the configured `DEVTO_AUTHOR_USERNAME`. Set that repository
variable only after maintainers select the official publishing account. An
optional `DEVTO_ORGANIZATION_ID` repository variable assigns the article to a
confirmed organization. The public `totalcross` organization lookup currently
returns 404, so do not invent or configure an organization ID.

Store the matching API key in the GitHub Actions secret `DEVTO_API_KEY`. The
adapter searches the authenticated user's drafts and published articles for the
exact canonical URL, then updates the match or creates it. A retry therefore
does not create a second DEV article for that canonical page.

Workflow settings:

- `dry_run` defaults to `true`. Turn it off only for the selected API operation.
- `intent=draft` creates or updates an unpublished DEV draft after the canonical
  TotalCross page is live.
- `intent=publish` is rejected unless `editorial_approved=true` and `dry_run=false`.
- A source article with `draft: true` cannot be sent to DEV.

Example after the canonical article is live:

```sh
npm run cross-post -- --article <article-id> --destination dev \
  --intent draft --trigger manual --live --output-dir /tmp/totalcross-dev-draft
```

## Medium

There is no Medium API integration. Do not request or depend on a deprecated
integration token. Medium's official [Import a story](https://help.medium.com/hc/en-us/articles/214550207-Importing-a-post-to-Medium)
tool automatically sets a canonical URL from the source article. To prepare a
copy, open Medium's **Stories → Import a story**, import the deployed TotalCross
URL, and review the title, body, links, and cover.

Submit the imported draft to the official [TotalCross Community publication](https://medium.com/totalcross-community)
for editor review. The publication is linked from the official TotalCross
[community page](https://totalcross.com/community/). Keep the story unpublished
until the maintainer approves it. If import is unavailable, use the exported
`article.md`, set the source URL under [canonical settings](https://help.medium.com/hc/en-us/articles/360033930293-Set-a-canonical-link),
and submit the draft to the publication. Medium requires a human to submit and
the publication editor to review and publish a contributor's draft.

Medium has no automated upsert. Before retrying an import, search the publication
for the exact canonical URL and edit or resubmit the existing story rather than
creating another one. After publication, pass its URL as `record_url` to the
workflow. The record-only path makes GET requests, verifies the Medium page's
canonical link points to TotalCross.com, and stores its URL and status in the run
artifact; it does not publish or edit the Medium story.

## Automatic use after deployment

Future post-deployment automation must invoke the CLI with its default
`automatic` trigger. That path honors `crossPost.dev: true` or
`crossPost.medium: true` and otherwise skips. It must remain downstream of a
successful canonical Pages deployment and must never become a prerequisite of
the deployment job. Release posts should keep both flags disabled unless a
maintainer intentionally schedules that destination.
