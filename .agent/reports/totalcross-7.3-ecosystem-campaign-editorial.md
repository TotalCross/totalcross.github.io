<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# TotalCross 7.3.0 ecosystem campaign handoff

## Decision and status

The technical SDK release is independent and may proceed through its SDK
distribution, Maven Central, GitHub Release, changelog, release notes, versioned
Javadoc, and GitBook work. Documentation is coordinated but non-blocking.
Plugins follow the SDK; the promotional campaign follows the plugin releases
and confirmed compatibility. This website change does not modify or gate the
SDK pipeline.

The canonical article is prepared at
`https://totalcross.com/blog/totalcross-7-3-0/`, reusing the existing cover. It
remains `draft: true`; the preparation date must be replaced with the confirmed
campaign date. Its `PLUGIN_LAUNCH_HOLD` marker and all five `crossPost` flags
remain disabled until the checklist is complete. The content guard rejects a
public article while the marker remains.

## Outstanding plugin evidence

Before removing the hold, supply the real plugin inventory and, for each item:

- Published name, version, release date, and marketplace URL.
- Verified TotalCross SDK, IDE/host, and operating-system compatibility.
- Capabilities supported by release notes or product documentation.
- Installation steps and user-facing documentation.
- Owner-approved screenshots or demonstrations and media rights/credits.
- Release-owner approval for the campaign description.

No plugin names, dates, compatibility, marketplace pages, screenshots, demos, or
capability claims were invented. The existing TotalCross cover is reused; no
speculative media was created.

## Independent channel configuration

| Channel | Prepared path | Maintainer requirements |
| --- | --- | --- |
| Website | Canonical Astro announcement | Confirm SDK/plugin links, clear hold after evidence, set campaign date, approve and deploy the page |
| DEV.to | Forem API draft upsert; separately authorized publish action | Select the official author handle; configure `DEVTO_AUTHOR_USERNAME` and the matching `DEVTO_API_KEY`; verify any organization ID separately |
| Medium | Manual import and canonical-link review | Contributor access to the TotalCross Community publication and editor approval |
| Hashnode | Optional API draft upsert; manual publication | Approved account and publication, `HASHNODE_EXPECTED_USERNAME`, `HASHNODE_PUBLICATION_ID`, `HASHNODE_PUBLICATION_URL`, a `HASHNODE_PAT`, and an active Pro publication |
| Substack | One-time launch-edition draft | Publication editor/owner access, approved audience/comments settings, and separate approval for email/app delivery |
| LinkedIn | Concise one-time post, existing cover, canonical link | Confirm personal account or organization page and posting role; keep API integration disabled until current app access and permissions are approved |

The workflow defaults to `destination=none`, dry-run mode, no external-action
authorization, and no editorial approval. DEV/Hashnode API secrets are exposed
to the workflow step only for their selected channel when external-action
authorization is enabled and dry-run is off. Substack and LinkedIn remain manual;
no draft, post, newsletter, or other external write was created in this task.

## Prepared channel copy

- `docs/campaigns/totalcross-7-3-0/substack.md` is one launch edition with no
  recurring cadence. The publisher must confirm audience and email/app delivery
  before sending.
- `docs/campaigns/totalcross-7-3-0/linkedin.md` is concise and uses the existing
  cover image plus canonical article link. Publish only from an approved
  identity.
- DEV, Medium, and Hashnode receive independent packages through
  `npm run cross-post`; only DEV and Hashnode have opt-in draft APIs.

See `docs/releases/7.3.0-ecosystem-launch-checklist.md` for durable plugin
evidence, assets, link checks, and per-channel launch records.
