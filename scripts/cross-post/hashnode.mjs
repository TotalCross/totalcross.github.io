/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

const endpoint = "https://gql-beta.hashnode.com";

function tagValue(value) {
  const slug = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
  return { slug, name: value };
}

export function createHashnodePayload(article, publicationId) {
  const coverImageUrl = article.coverImage
    ? new URL(article.coverImage, "https://totalcross.com").href
    : undefined;
  return {
    publicationId,
    title: article.title,
    subtitle: article.subtitle || undefined,
    contentMarkdown: article.body,
    tags: article.tags.slice(0, 15).map(tagValue),
    originalArticleURL: article.canonicalUrl,
    metaTags: {
      title: article.title,
      description: article.description,
      ...(coverImageUrl ? { image: coverImageUrl } : {}),
    },
    ...(coverImageUrl ? {
      coverImageOptions: {
        coverImageURL: coverImageUrl,
      },
    } : {}),
  };
}

async function graphQL(query, variables, { apiKey, fetchImpl = fetch }) {
  if (!apiKey) throw new Error("HASHNODE_PAT is required for a live Hashnode draft write");
  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
      "x-hashnode-client": "totalcross-site-cross-post",
    },
    body: JSON.stringify({ query, variables }),
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Hashnode GraphQL returned an unreadable response (${response.status})`);
  }
  if (!response.ok) throw new Error(`Hashnode GraphQL request failed (${response.status})`);
  if (payload?.errors?.length) {
    const errors = payload.errors.map((error) => String(error.message ?? "Unknown GraphQL error"));
    if (errors.some((message) => /active pro plan/i.test(message))) {
      throw new Error("Hashnode draft API requires an active Pro plan on the target publication");
    }
    throw new Error(`Hashnode GraphQL error: ${errors.join("; ").slice(0, 400)}`);
  }
  return payload?.data;
}

function normalizedUrl(value, label) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be an absolute HTTPS URL`);
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error(`${label} must be an absolute HTTPS URL without credentials`);
  }
  url.search = "";
  url.hash = "";
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/`;
  return url.href;
}

async function verifyAccount({ apiKey, expectedUsername, fetchImpl }) {
  if (!expectedUsername) throw new Error("HASHNODE_EXPECTED_USERNAME must identify the approved account");
  const data = await graphQL("query CurrentHashnodeUser { me { username } }", {}, { apiKey, fetchImpl });
  const actual = data?.me?.username;
  if (typeof actual !== "string" || actual.toLowerCase() !== expectedUsername.toLowerCase()) {
    throw new Error(`Hashnode PAT resolved to ${actual ?? "an unknown account"}; expected ${expectedUsername}`);
  }
  return actual;
}

async function verifyPublication({ apiKey, publicationId, publicationUrl, fetchImpl }) {
  if (!publicationId) throw new Error("HASHNODE_PUBLICATION_ID is required for a Hashnode draft write");
  if (!publicationUrl) throw new Error("HASHNODE_PUBLICATION_URL must identify the approved publication");
  const data = await graphQL(
    "query VerifyHashnodePublication($id: ObjectId!) { publication(id: $id) { id url title } }",
    { id: publicationId },
    { apiKey, fetchImpl },
  );
  const publication = data?.publication;
  if (!publication) throw new Error("Hashnode API did not return the configured publication");
  if (publication.id !== publicationId) throw new Error("Hashnode API returned a different publication ID");
  if (normalizedUrl(publication.url, "Hashnode publication URL") !== normalizedUrl(publicationUrl, "HASHNODE_PUBLICATION_URL")) {
    throw new Error("Hashnode publication URL does not match HASHNODE_PUBLICATION_URL");
  }
  return publication;
}

async function findDraftsByCanonicalUrl({ apiKey, publicationId, canonicalUrl, fetchImpl }) {
  const query = `query HashnodeDrafts($id: ObjectId!, $first: Int!, $after: String) {
    publication(id: $id) {
      id
      drafts(first: $first, after: $after) {
        edges { node { id canonicalUrl } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }`;
  let after = null;
  const matches = [];
  for (let page = 0; page < 100; page += 1) {
    const data = await graphQL(query, { id: publicationId, first: 50, after }, { apiKey, fetchImpl });
    const connection = data?.publication?.drafts;
    if (!connection) throw new Error("Hashnode API did not return the publication drafts connection");
    matches.push(...connection.edges.map((edge) => edge.node).filter((draft) => draft.canonicalUrl === canonicalUrl));
    if (!connection.pageInfo.hasNextPage) return matches;
    after = connection.pageInfo.endCursor;
    if (!after) throw new Error("Hashnode draft pagination returned no cursor");
  }
  throw new Error("Hashnode draft lookup exceeded 100 pages");
}

export async function upsertHashnodeDraft(article, options) {
  const { apiKey, expectedUsername, publicationId, publicationUrl, fetchImpl = fetch } = options;
  const author = await verifyAccount({ apiKey, expectedUsername, fetchImpl });
  const publication = await verifyPublication({ apiKey, publicationId, publicationUrl, fetchImpl });
  const matches = await findDraftsByCanonicalUrl({ apiKey, publicationId, canonicalUrl: article.canonicalUrl, fetchImpl });
  if (matches.length > 1) {
    throw new Error(`Hashnode has ${matches.length} drafts for this canonical URL; resolve duplicates manually`);
  }

  const draftInput = createHashnodePayload(article, publicationId);
  const existing = matches[0];
  const updateFields = Object.fromEntries(Object.entries(draftInput).filter(([key]) => key !== "publicationId"));
  const data = existing
    ? await graphQL(
        `mutation UpdateHashnodeDraft($input: UpdateDraftInput!) {
          updateDraft(input: $input) { draft { id title canonicalUrl } }
        }`,
        { input: { draftId: existing.id, ...updateFields } },
        { apiKey, fetchImpl },
      )
    : await graphQL(
        `mutation CreateHashnodeDraft($input: CreateDraftInput!) {
          createDraft(input: $input) { draft { id title canonicalUrl } }
        }`,
        { input: draftInput },
        { apiKey, fetchImpl },
      );
  const draft = existing ? data?.updateDraft?.draft : data?.createDraft?.draft;
  if (!draft?.id) throw new Error("Hashnode draft mutation returned no draft ID");
  return {
    operation: existing ? "update" : "create",
    author,
    publication: publication.url,
    draft,
  };
}
