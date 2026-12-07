<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Publishing release Javadocs

The site build prepares the versioned SDK Javadocs from immutable GitHub Release
assets. The generated routes are `/doc/<version>/`, `/doc/latest/`, and `/doc/`
(the latter two point to the newest version in `scripts/javadoc-releases.mjs`).
The current legacy host at `https://rs.totalcross.com/doc/` is separate and is
not changed by this workflow.

Do not announce a route until a maintainer has authorized the Pages deployment
and the deployed page has been checked in a browser.

## Add a release

1. Wait for the stable SDK GitHub Release to be published with
   `totalcross-sdk-<version>-javadoc.jar`. The preparer rejects drafts,
   prereleases, missing assets, unstable tags, and assets without GitHub's
   SHA-256 digest.
2. Validate the immutable release asset locally without publishing. For
   example:

   ```sh
   npm ci
   node scripts/prepare-javadocs.mjs \
     --version-or-tag v7.3.0 \
     --dist /tmp/totalcross-javadocs-v7.3.0 \
     --report /tmp/totalcross-javadocs-v7.3.0-report.json
   ```

   The report's `proposedManifestEntry` contains the version, tag commit,
   artifact URL, and verified digest. This command writes only its local
   output directory.
3. Review and add that entry, in ascending version order, to
   `scripts/javadoc-releases.mjs`. Keep existing entries and digests unchanged.
   Open a focused PR and wait for the website's normal validation before
   merging. This source manifest is the allowlist for routes that can be
   deployed.
4. In GitHub Actions, run **Release Javadocs** with the version or `v` tag.
   The `publish_pages` input defaults to `false`: this dry run builds the full
   site, confirms the tag, release state, asset digest, and manifest entry,
   validates representative package/class/method pages and all local HTML
   links, then uploads a publication report. Review that report before
   continuing.
5. Run **Release Javadocs** again with `publish_pages` set to `true` to deploy
   the full validated site. The workflow reuses the canonical Pages build and
   shares its `pages` concurrency group with routine site deployments.
6. After the deployment succeeds, verify all three routes in a browser:
   `/doc/<version>/`, `/doc/latest/`, and `/doc/`. Confirm the versioned page
   displays the expected SDK version and that a representative method anchor
   opens. Only then share the route.

The workflow consumes the already published Javadoc jar; it does not build the
SDK or publish SDK binaries. The JAR digest from the Release API must match the
downloaded bytes. Historical outputs are rebuilt from their pinned assets on
each Pages deployment, and the preparer refuses a changed provenance record or
an unmanifested version. Rerunning the same version is safe and repeatable.

## Release checklist

- [ ] Stable SDK release and version-matched Javadoc jar are available.
- [ ] Candidate Javadoc has a GitHub SHA-256 digest and resolves to the expected
  tag commit.
- [ ] Reviewed manifest PR adds the new immutable version entry.
- [ ] **Release Javadocs** dry run passes and its report is reviewed.
- [ ] Maintainer explicitly selects `publish_pages: true` for the deployment.
- [ ] Versioned route, latest route, root alias, and representative API method
  are verified after deployment.
- [ ] GitBook links are updated only after the public route is confirmed and
  the current GitBook synchronization/publishing path is confirmed.

If the final SDK release does not exist yet, do not add a guessed manifest
record or run the publishing workflow. The already pinned releases continue to
build and remain available.
