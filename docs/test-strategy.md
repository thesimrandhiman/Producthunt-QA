# Test strategy: Product Hunt

Makers come to Product Hunt to be ranked fairly. Visitors come to find new products. Both
depend on votes and rankings being right, so that is where I would spend most of my time.

## Priorities

| | Risk | Why it matters | Tests today |
|---|---|---|---|
| 1 | Votes are wrong or misleading | Votes decide who wins the day | Browser: logged-out voting |
| 2 | Rankings are wrong | Makers rely on them being fair | Browser: site against API. API: vote order |
| 3 | Private data is exposed | It harms users and trust | API: token checks. By hand: schema, headers |
| 4 | Visitors can't find products | It is why they visit | Browser: homepage, search, product pages |
| 5 | API data is incomplete | Integrations break silently | API: pagination, lookup, invalid queries |

The biggest gap is signed-in voting: one vote per person, and undoing a vote. It needs test
accounts and a staging site, because voting on the live site would change real rankings. Load
on busy launch days would be my next concern.

## Approach

- Check data through the API, which is faster and more stable. Keep browser tests for the few
  journeys that would hurt users if they broke.
- Use past launch days where possible, because today's ranking keeps changing.
- Keep known bugs in the suite as expected failures, so we notice when they are fixed.
- Test by hand where automation is weak: new features, permissions and accessibility.

## When tests would run

If we owned the site, I would run them at three points. In this repository, browser tests run
only on demand.

- **Every pull request:** type check and all tests, on staging. A failure blocks the merge.
- **After each deployment:** voting and ranking tests. A failure means considering a rollback.
- **Always, in production:** monitor GraphQL errors, failed votes and ranking delays, and alert
  the on-call engineer.

A release is ready when no open bug affects votes, rankings or private data, and every priority
1 and 2 test has run and passed. A skipped test doesn't count.
