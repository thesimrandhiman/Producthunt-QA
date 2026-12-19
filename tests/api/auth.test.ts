import { describe, expect, test } from 'bun:test';
import { graphql } from './client';

const QUERY = '{ posts(first: 1) { edges { node { id } } } }';

describe('API authentication', () => {
  test.each([
    ['no token', undefined],
    ['an invalid token', 'not-a-real-token'],
  ])('rejects a request with %s', async (_case, token) => {
    const { status, body } = await graphql(QUERY, { token });

    expect(status).toBe(401);
    expect(body.data).toBeNull();
    expect(body.errors).toEqual([
      expect.objectContaining({ error: 'invalid_oauth_token' }),
    ]);
  });
});
