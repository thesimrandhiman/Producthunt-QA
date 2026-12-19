import { describe, expect, test } from 'bun:test';
import { graphql, requireToken } from './client';

interface Post {
  id: string;
  name: string;
  votesCount: number;
  createdAt: string;
}

interface PostsData {
  posts: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    edges: Array<{ node: Post }>;
  };
}

interface PostData {
  post: Post | null;
}

const POSTS_QUERY = `
  query Posts(
    $first: Int!
    $after: String
    $order: PostsOrder
    $postedAfter: DateTime
    $postedBefore: DateTime
  ) {
    posts(
      first: $first
      after: $after
      order: $order
      postedAfter: $postedAfter
      postedBefore: $postedBefore
    ) {
      pageInfo { hasNextPage endCursor }
      edges { node { id name votesCount createdAt } }
    }
  }
`;

const POST_QUERY = `
  query Post($id: ID!) {
    post(id: $id) { id name votesCount createdAt }
  }
`;

// Cursors are offsets, so results can shift while a live ranking changes.
// A past month keeps the pagination and ordering tests stable.
const PAST_MONTH = {
  postedAfter: '2025-11-01T00:00:00Z',
  postedBefore: '2025-12-01T00:00:00Z',
};

async function fetchPosts(variables: Record<string, unknown>) {
  const { status, body } = await graphql<PostsData>(POSTS_QUERY, {
    token: requireToken(),
    variables,
  });

  expect(body.errors).toBeUndefined();
  expect(status).toBe(200);
  if (!body.data) throw new Error('Expected the response to contain data');

  const { edges, pageInfo } = body.data.posts;
  return { posts: edges.map((edge) => edge.node), pageInfo };
}

/** Without this, an ignored date filter would go unnoticed. */
function expectFromPastMonth(posts: Post[]) {
  for (const { createdAt } of posts) {
    expect(createdAt >= PAST_MONTH.postedAfter).toBe(true);
    expect(createdAt < PAST_MONTH.postedBefore).toBe(true);
  }
}

describe('Posts', () => {
  test('returns the requested number of distinct, complete posts', async () => {
    const { posts } = await fetchPosts({ first: 3 });

    expect(posts).toHaveLength(3);
    expect(new Set(posts.map((post) => post.id)).size).toBe(3);

    for (const post of posts) {
      expect(post.name.trim()).not.toBe('');
      expect(post.votesCount).toBeGreaterThanOrEqual(0);
    }
  });

  test('continues from the cursor without repeating or skipping posts', async () => {
    const query = { ...PAST_MONTH, order: 'NEWEST' };
    const all = await fetchPosts({ ...query, first: 6 });
    const page1 = await fetchPosts({ ...query, first: 3 });
    expect(page1.pageInfo.hasNextPage).toBe(true);

    const page2 = await fetchPosts({
      ...query,
      first: 3,
      after: page1.pageInfo.endCursor,
    });

    const ids = (posts: Post[]) => posts.map((post) => post.id);
    expect(all.posts).toHaveLength(6);
    expectFromPastMonth(all.posts);
    expect([...ids(page1.posts), ...ids(page2.posts)]).toEqual(ids(all.posts));
  });

  test('orders posts by votes, highest first', async () => {
    const { posts } = await fetchPosts({
      ...PAST_MONTH,
      first: 10,
      order: 'VOTES',
    });

    const votes = posts.map((post) => post.votesCount);
    expect(votes).toHaveLength(10);
    expectFromPastMonth(posts);
    expect(votes).toEqual([...votes].sort((a, b) => b - a));
  });
});

describe('Single post', () => {
  test('looks up a listed post by ID', async () => {
    const { posts } = await fetchPosts({ ...PAST_MONTH, first: 1 });
    expect(posts).toHaveLength(1);
    const listed = posts[0]!;

    const { status, body } = await graphql<PostData>(POST_QUERY, {
      token: requireToken(),
      variables: { id: listed.id },
    });

    expect(status).toBe(200);
    expect(body.errors).toBeUndefined();
    expect(body.data?.post).toMatchObject({ id: listed.id, name: listed.name });
  });

  test('returns null for an unknown ID', async () => {
    const { status, body } = await graphql<PostData>(POST_QUERY, {
      token: requireToken(),
      variables: { id: '0' },
    });

    expect(status).toBe(200);
    expect(body.errors).toBeUndefined();
    expect(body.data).toEqual({ post: null });
  });
});

describe('Query validation', () => {
  test('rejects a field that is not in the schema', async () => {
    const { status, body } = await graphql(
      '{ posts(first: 1) { edges { node { notARealField } } } }',
      { token: requireToken() }
    );

    // GraphQL reports query errors in the body, with a 200 status.
    expect(status).toBe(200);
    expect(body.data).toBeUndefined();
    expect(body.errors).toEqual([
      expect.objectContaining({
        message: expect.stringContaining('notARealField'),
      }),
    ]);
  });
});
