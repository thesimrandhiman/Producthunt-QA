export const API_URL = 'https://api.producthunt.com/v2/api/graphql';
const TIMEOUT_MS = 10_000;

/** Returned for a missing or invalid token, and when the rate limit is reached. */
export interface AuthError {
  error: string;
  error_description: string;
}

/** Standard GraphQL error, such as an unknown field or a bad argument. */
export interface GraphQLError {
  message: string;
}

export interface ApiResult<TData> {
  status: number;
  body: {
    data?: TData | null;
    errors?: Array<AuthError | GraphQLError>;
  };
}

interface RequestOptions {
  token?: string;
  variables?: Record<string, unknown>;
}

/**
 * Sends one GraphQL request. It returns the HTTP status and body without
 * throwing on API errors, so tests can check failures as well as successes.
 * The exception is the rate limit, which would otherwise look like a product bug.
 * TData describes the expected data; it is not checked at runtime.
 */
export async function graphql<TData>(
  query: string,
  { token, variables }: RequestOptions = {}
): Promise<ApiResult<TData>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const body = (await response.json()) as ApiResult<TData>['body'];

  const rateLimited = body.errors?.some(
    (error) => 'error' in error && error.error === 'rate_limit_reached'
  );
  if (rateLimited) {
    const seconds = response.headers.get('x-rate-limit-reset') ?? 'unknown';
    throw new Error(
      `Product Hunt API rate limit reached. Seconds until it resets: ${seconds}.`
    );
  }

  return { status: response.status, body };
}

/** Fails loudly, so a missing token can't look like a passing run. */
export function requireToken(): string {
  const token = process.env.PRODUCT_HUNT_TOKEN;
  if (!token) {
    throw new Error(
      'PRODUCT_HUNT_TOKEN is not set. Copy .env.example to .env and add your developer token.'
    );
  }
  return token;
}
