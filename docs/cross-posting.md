<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Optional article distribution

The official TotalCross website is the canonical publisher. External distribution
runs separately from the Pages build and the SDK release pipeline. A channel is
selected and handled independently; the safe defaults are `destination=none`,
dry-run enabled, API-action authorization disabled, and editorial approval
disabled.

## Prepare one channel at a time

Select a destination explicitly to write a local review package. The command
defaults to no destination and dry-run mode:

```sh
npm run cross-post -- --article totalcross-7-3-0 --destination dev \
  --intent draft --trigger manual --output-dir /tmp/totalcross-dev-draft

npm run cross-post -- --article totalcross-7-3-0 --destination hashnode \
  --intent draft --trigger manual --output-dir /tmp/totalcross-hashnode-draft

npm run cross-post -- --article totalcross-7-3-0 --destination substack \
  --intent draft --trigger manual --output-dir /tmp/totalcross-substack-edition
```

Each package contains `article.md` and `metadata.json`; Substack and LinkedIn
also include their concise channel copy. The package does not contact or publish
to those channels. The Medium metadata includes import/canonical instructions,
the DEV metadata contains its Forem API v1 payload, and the Hashnode metadata
describes its canonical-URL draft upsert. No credential is written to an output
package.

The manual `Distribute canonical article` workflow accepts one destination per
run. `none` is selected by default. Its 90-day artifact contains the package and
`result.json`, with destination, canonical URL, status, article URL, and errors.
The workflow is not a Pages deployment dependency. The article must be live on
TotalCross.com before a live API write or manual-publication record is allowed.

## Authorization and results

- A live DEV or Hashnode API write needs `dry_run=false` and
  `authorize_external_action=true` (or `--authorize-external-action`). The
  workflow also needs the relevant secret and verified account variables.
- A live request with `intent=publish` also needs
  `editorial_approved=true` (or `--editorial-approved`).
- The DEV adapter may create/update a draft or publish through Forem API v1.
- The Hashnode adapter can create/update drafts only. Publishing a Hashnode post
  remains a separate action in the Hashnode editor.
- Medium, Substack, and LinkedIn have no write integration here. Turning off
  dry-run produces manual instructions, not an external post or send.
- `record_url` records a completed manual publication. Medium is fetched and its
  canonical link is checked. Hashnode, Substack, and LinkedIn URLs are stored as
  publisher-provided values and are not represented as remotely verified.
- A failed channel has its own result; retry that channel only. DEV and Hashnode
  drafts use canonical-URL upserts. Duplicate Hashnode canonical matches stop
  for manual resolution.

No token values belong in source, workflow outputs, logs, or packages.

## DEV Community / Forem

The adapter uses current [Forem API v1](https://developers.forem.com/api/v1)
fields for `published`, `canonical_url`, `main_image`, tags, and optional
organization ownership. Before any live write it calls `/api/users/me` and
checks the API key against `DEVTO_AUTHOR_USERNAME`. Set that repository variable
only after selecting the official author account. Set `DEVTO_ORGANIZATION_ID`
only after independently verifying the organization; the public `totalcross`
organization lookup returned 404 during the earlier PR preparation.

Store the matching API key in the GitHub Actions secret `DEVTO_API_KEY`. The
adapter searches the authenticated user's drafts and published articles for the
canonical URL, then updates the match or creates it. A retry will not make a
second DEV article for the same canonical page.

Example for an authorized draft write after the canonical page is public:

```sh
npm run cross-post -- --article <article-id> --destination dev \
  --intent draft --trigger manual --live --authorize-external-action \
  --output-dir /tmp/totalcross-dev-draft
```

Publishing is a separate run with `--intent publish`, `--live`,
`--authorize-external-action`, and `--editorial-approved`.

## Hashnode

The optional draft adapter uses the official GraphQL API at
[`gql-beta.hashnode.com`](https://github.com/Hashnode/gql-skill/blob/main/skills/gql-api/SKILL.md).
It checks the configured account with `me`, confirms the publication ID and
URL, searches the authenticated author's paginated drafts for the exact canonical
URL, then creates or updates one draft. It sends the website article as
`originalArticleURL` and uses the existing cover image. A second exact match
fails for manual resolution rather than picking one arbitrarily.

Hashnode documents every write mutation and publication-scoped draft access as
requiring an active Pro publication. If the API reports the Pro-plan gate, the
adapter stops; it does not retry. Set these repository values only after a
maintainer confirms the account and publication:

- Actions secret: `HASHNODE_PAT` (a high-privilege credential; never log, paste,
  or commit it).
- Repository variables: `HASHNODE_EXPECTED_USERNAME`,
  `HASHNODE_PUBLICATION_ID`, and `HASHNODE_PUBLICATION_URL`.

The website article must be live first. Select `destination=hashnode`,
`intent=draft`, `dry_run=false`, and `authorize_external_action=true` to request
the API upsert. Review and publish the draft manually in Hashnode; there is no
automatic Hashnode publish action in this workflow.

## Medium

There is no Medium API integration. Do not request or rely on a deprecated
integration token. Medium's official [Import a story](https://help.medium.com/hc/en-us/articles/214550207-Importing-a-post-to-Medium)
tool is web-only and sets the canonical URL from the source article.

Import the live TotalCross URL, review the imported title, body, links, image,
and canonical metadata, then submit the draft to the official
[TotalCross Community publication](https://medium.com/totalcross-community) for
editor review. If import is unavailable, use the generated `article.md` and set
the source URL under Medium's [canonical settings](https://help.medium.com/hc/en-us/articles/360033930293-Set-a-canonical-link).
The publication's [submission process](https://help.medium.com/hc/en-us/articles/213904978-How-to-submit-a-story-to-a-publication)
requires human/editor review. Before retrying, search the publication for the
exact canonical URL and reuse an existing story.

After publication, pass the Medium story URL as `record_url`; the workflow fetches
it, verifies that its canonical link points to TotalCross.com, and records the
URL without editing or publishing the story.

## Substack

Use [`docs/campaigns/totalcross-7-3-0/substack.md`](campaigns/totalcross-7-3-0/substack.md)
for a single launch edition. The workflow exports the copy but does not connect
to a Substack account. In the editor, confirm the publication, audience,
comments, sender, and whether email/app delivery is enabled. Email/app delivery
requires its own explicit approval. Do not schedule the post or promise a future
newsletter cadence. Follow Substack's [post editor and publish flow](https://support.substack.com/hc/en-us/articles/360037831771-How-do-I-publish-a-new-post-on-Substack).
After a manually approved publication, the workflow can record the supplied URL;
it does not remotely verify the post.

## LinkedIn

Use [`docs/campaigns/totalcross-7-3-0/linkedin.md`](campaigns/totalcross-7-3-0/linkedin.md)
for one concise, link-led post. The existing cover image is its prepared visual.
The workflow does not call the LinkedIn API because no app, token, account, or
posting role is configured. If API publishing is introduced later, recheck the
current [Posts API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api?view=li-lms-2026-01),
[API product access](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access?view=li-lms-2026-03),
permissions, and organization role before enabling it. Choose the intended
personal account or organization page and publish only after separate
maintainer approval.

## Automatic use after deployment

Future post-deployment automation must keep its destination allowlist explicit
and default-off. It must be downstream of a successful canonical Pages
deployment and must never block that deployment or SDK publication. Automatic
dispatch honors each article's `crossPost.<channel>` flag; the 7.3.0 article
keeps `dev`, `medium`, `hashnode`, `substack`, and `linkedin` false. The present
workflow is manually triggered and independent of Pages.
