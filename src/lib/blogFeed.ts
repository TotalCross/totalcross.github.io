/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import rss from "@astrojs/rss";

import { getPublishedPosts, postPath } from "./content";

export async function blogFeed(site: URL | undefined, language: "en" | "pt-BR") {
  const posts = (await getPublishedPosts()).filter((post) => post.data.language === language);
  return rss({
    title: "TotalCross Blog",
    description: language === "en" ? "TotalCross releases, engineering and community stories" : "Novidades, engenharia e comunidade do TotalCross",
    site: site ?? "https://totalcross.com",
    customData: `<language>${language}</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.publishDate,
      link: postPath(post),
      categories: [...post.data.categories, ...post.data.tags],
    })),
  });
};
