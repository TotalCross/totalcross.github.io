<!--
SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
SPDX-License-Identifier: MIT
-->

# Publishing articles

Create `src/content/blog/en/example.md` or use MDX for interactive examples.
Keep the final filename unique within its language. The filename becomes the slug.
Register authors under `src/content/authors/` with a name, bio and optional URL.

```yaml
---
# SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
# SPDX-License-Identifier: CC-BY-4.0
title: "Building a responsive interface"
description: "How to adapt a TotalCross screen to different display densities."
publishDate: 2026-12-14T12:00:00Z
author: totalcross-team
language: en
translationKey: responsive-interface
tags: [Layout, Java]
categories: [Engineering]
draft: true
coverImage: ../../../assets/blog/example.jpg
coverAlt: "The same screen on two displays"
action:
  label: Get started
  href: https://totalcross.com/get-started/
---
```

Supply a local image relative to the source file or omit both cover fields.
Keep important details in the center for the 1200 × 630 social crop.
Check rights and license mapping before adding media. The action is optional.
MDX can embed a native video with controls, a poster and preload="none".
Provide captions for spoken content. Check the generated media budget.

For a translation, use `src/content/blog/pt-br/example.md`, language `pt-BR`,
the same translationKey and translated metadata. Each language has its own
canonical URL, index and RSS feed. Author, tag and category archives include
both languages. The Portuguese index appears with its first published post.

Use a local branch with draft false and a past timestamp for preview. Drafts
and future entries are excluded even in development. A scheduled timestamp
needs a subsequent build. Keep private material out of the public repository.

Run the checks from README, then inspect the cover, language links, code blocks
and sharing controls on mobile and desktop. Confirm the latest new English
article appears on the homepage. Merging to main deploys the site. Check the
live canonical URL before any optional [Medium import](cross-posting.md).
