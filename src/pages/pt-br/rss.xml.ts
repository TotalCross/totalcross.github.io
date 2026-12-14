/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

import type { APIRoute } from "astro";
import { blogFeed } from "../../lib/blogFeed";

export const GET: APIRoute = ({ site }) => blogFeed(site, "pt-BR");
