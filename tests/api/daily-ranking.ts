import { graphql, requireToken } from './client';

interface RankingData {
  posts: { edges: Array<{ node: { name: string } }> };
}

const RANKING_QUERY = `
  query DailyRanking($first: Int!, $from: DateTime!, $to: DateTime!) {
    posts(
      first: $first
      featured: true
      order: RANKING
      postedAfter: $from
      postedBefore: $to
    ) {
      edges { node { name } }
    }
  }
`;

/** Names of the top featured launches in a time window, best first. */
export async function fetchDailyRanking(options: {
  from: string;
  to: string;
  count: number;
}): Promise<string[]> {
  const { body } = await graphql<RankingData>(RANKING_QUERY, {
    token: requireToken(),
    variables: { first: options.count, from: options.from, to: options.to },
  });
  if (!body.data) {
    throw new Error(`Ranking query failed: ${JSON.stringify(body.errors)}`);
  }
  return body.data.posts.edges.map((edge) => edge.node.name);
}
