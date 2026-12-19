# Exploratory testing and security findings

Product Hunt website and GraphQL API v2, tested on 18 and 19 December 2026.

I found no serious security issues. The most important bug is F1, where an upvote appears
to count when it doesn't.

| ID | Finding | Severity |
|---|---|---|
| F1 | Upvote count goes up for logged-out visitors | Medium |
| F2 | `posts` returns at most 20 items without warning | Medium |
| F3 | `post(id:)` also accepts a slug | Low |
| F4 | API Explorer link in the docs is dead | Low |
| F5 | Small API queries cost at least 100 points | Low |
| F6 | Security header and disclosure gaps | Low |
| F7 | Footer social links have no accessible name | Low |
| F8 | Vote button and sign-in window are unclear to screen readers | Low |

## Scope

I tested the homepage, leaderboards, logged-out voting, product pages, topics and the
public API. I did not test search, signed-in features or mobile layouts.

API testing was limited to read-only queries with my own developer token. I did no load
testing and did not try to reach other users' private data.

Cloudflare blocks some automated visits, and those tests are skipped. A few early page
views used a browser that did not identify itself as automated. I stopped using it on the
main site once I noticed. Product Hunt's terms restrict scraping and automated processes,
so the browser tests run in CI only when started manually.

## Findings

### F1. Upvote count goes up for logged-out visitors (Medium)

**Steps**

1. While logged out, open `/leaderboard/daily/2025/11/4`.
2. Click the upvote button on any launch.
3. Close the "Sign up to vote" window with Escape.

**Expected:** the count stays the same until a vote is accepted.

**Actual:** the count goes up by one (620 to 621) and stays there until the page is
reloaded. The browser sent no vote request.

**Impact:** visitors can leave believing they voted. Makers lose votes and Product Hunt
loses sign-ups.

Reproduced on two launches and covered by `tests/e2e/voting.spec.ts`.

### F2. `posts` returns at most 20 items without warning (Medium)

**Steps:** query `posts(first: 100) { pageInfo { hasNextPage } edges { node { id } } }`.

**Expected:** 100 posts, an error, or a documented maximum.

**Actual:** 20 posts with no error. `hasNextPage` is `true`, so the rest can be fetched,
but I found no mention of the limit on the docs home page or the query reference page.

**Impact:** a client that doesn't check `hasNextPage` loses data without knowing.

### F3. `post(id:)` also accepts a slug (Low)

**Steps:** query `post(id: "abc") { id slug }`.

**Expected:** `null` or an error, because `slug` is a separate argument.

**Actual:** post `128802`, whose slug is `abc`. The same happens with `guideflow`, which
returns post `1040214`.

**Impact:** a wrong ID can return an unrelated post instead of failing.

### F4. API Explorer link in the docs is dead (Low)

**Steps:** open `https://api.producthunt.com/v2/docs`, expand **GraphQL** and click
**API Explorer**.

**Actual:** `https://ph-graph-api-explorer.herokuapp.com/` returns a 404 with Heroku's
"No such app" page.

**Impact:** developers lose the documented way to try queries. The risk of someone else
claiming the address looks low, because Heroku has
[added random characters](https://devcenter.heroku.com/changelog-items/2597) to new app
addresses since June 2023. I did not try to claim it.

### F5. Small API queries cost at least 100 points (Low)

**Actual:** all four small queries I measured cost 100 points, including
`viewer { __typename }`. The limit is 6,250 points per 15 minutes, which allows about 62
such requests.

**Expected:** the docs say cost depends on the fields requested. They should also state
the minimum.

**Impact:** clients that fetch one item at a time reach the limit quickly.

### F6. Security header and disclosure gaps (Low)

- `Strict-Transport-Security` uses `preload` with a `max-age` of 30 days. Browser preload
  lists require at least one year.
- The API docs page has no `Content-Security-Policy` header.
- `/.well-known/security.txt` returns 404 on both domains, so researchers have no standard
  place to find a security contact.

### F7. Footer social links have no accessible name (Low)

The X and LinkedIn links in the homepage footer have no text or label, so a screen reader
can't say where they go. Adding an `aria-label` to each would fix this.

### F8. Vote button and sign-in window are unclear to screen readers (Low)

Upvote buttons are announced only as a number, such as "668". The sign-in window has no
`dialog` role, so it isn't announced as a window.

A label such as "Upvote Floqer, 668 votes" would fix the first. `role="dialog"` and
`aria-modal="true"` would fix the second.

## Open questions

These need more evidence before they can be called bugs.

- **Does the API reveal hidden votes?** The homepage hid vote counts in an early capture.
  The API returns them for today's posts, but I only checked after the website was showing
  them too. The two should be compared while the website still hides them.
- **Can pages of results overlap?** Cursors are encoded offsets (`MjA` is base64 for `20`),
  so a ranking change between requests could repeat or skip a post. I did not see it happen.
- **Why did the leaderboard stall?** After one click on "Weekly", the page stayed on the
  daily ranking for 15 seconds, although the server had answered in under a second. Five
  repeat runs passed.

## Checked with no issue found

| Area | Result |
|---|---|
| Missing or invalid token | 401 with `invalid_oauth_token` |
| Very expensive nested query | Rejected for exceeding the complexity limit |
| Invalid date, cursor or field | Clear error, no stack trace |
| Negative `first`, reversed date range | Empty list |
| Posts dated in the future | None returned |
| Leaderboard compared with the API | Same top five on 4 November 2025 |
| Plain HTTP on the docs page | Redirects to HTTPS |
| `User` type | No email field in the schema |
| Schema introspection | Enabled, reasonable for a documented public API |
| CORS | Any origin allowed, reasonable because a token is required |
