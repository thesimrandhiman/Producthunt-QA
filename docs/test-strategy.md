# Test strategy: Product Hunt

Makers come to Product Hunt to be ranked fairly, and visitors come to find new products.
Both rely on votes and rankings being right, so that is where I would spend most of my time.

## Priorities

| | Risk | Why it matters | Coverage |
|---|---|---|---|
| 1 | Votes are wrong or misleading | Votes decide who wins the day | E2E: logged-out voting |
| 2 | Rankings are wrong, or the site and API disagree | Makers and API users rely on them | E2E: site against API. API: vote order |
| 3 | Private data or actions are exposed | Harms users and trust | API: token checks. Manual: schema and headers |
| 4 | Visitors can't find launches | Discovery is why they visit | E2E: homepage, search, leaderboards, product pages |
| 5 | API clients get incomplete data | Integrations break silently | API: pagination, lookup, invalid queries |

The biggest gap is signed-in voting: one vote per person, and undoing a vote. It needs test
accounts and a staging site, because testing it live would affect real rankings.

## Approach

- Test data rules through the API, which is faster and more stable. Use the browser for
  what people see and click.
- Keep the browser suite small. Each test covers a journey that would hurt users if it broke.
- Use finished launch days, because today's ranking keeps changing.
- Keep known bugs in the suite as expected failures, so we notice when they are fixed.
- Explore by hand where automation is weak: new features, permissions, accessibility and
  mobile.

## When tests would run

This assumes we own the site. In this repository, the browser tests run only on demand.

| When | What | If it fails |
|---|---|---|
| Every pull request | Type check, API tests, E2E tests on staging | Block the merge |
| After each deployment | Voting and ranking journeys | Alert, consider a rollback |
| All the time in production | GraphQL errors, failed votes, ranking delays | Alert the on-call engineer |

GraphQL errors can arrive with HTTP 200, so monitoring has to read the response body.

## Known limits

- Cloudflare can block the browser tests. They are then skipped, so a green run only counts
  if nothing important was skipped.
- Load is not tested. Launch-day traffic would be my next concern.

## Ready to release when

- No open bug affects voting, ranking or private data.
- Every priority 1 and 2 test has run and passed, not been skipped.
- Every known failure has an owner.
