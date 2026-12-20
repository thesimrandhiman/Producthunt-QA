# Exploratory testing and security findings

Product Hunt website and GraphQL API v2, tested from 18 to 20 December 2026.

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
| F8 | Voting is hard to use with a keyboard or screen reader | Low |
| F9 | Impossible leaderboard dates show the wrong ranking | Low |
| F10 | `aria-label` is misspelled as `area-label` on many buttons | Low |
| F11 | "Weekly" link goes to the wrong year in late December | Low |

## Scope

I tested the homepage, leaderboards, logged-out voting, product pages, topics and the
public API. I tested in a desktop browser and only tried basic search. I did not
cover signed-in features or mobile layouts.

API testing was limited to read-only queries with my own developer token. I did no load
testing and did not try to reach other users' private data.

Cloudflare blocks some automated visits, and those tests are skipped. A few early page
views used a browser that did not identify itself as automated. I stopped using it on the
main site once I noticed. Product Hunt's terms restrict scraping and automated processes,
so the browser tests run in CI only when started manually.

## Security assessment

I found no way to read private data or act without a valid token. I only tested from the
outside, with one read-only token.

| Area | Result |
|---|---|
| Authentication | Missing and invalid tokens return 401 with `invalid_oauth_token` |
| Personal data | The `User` type has no email field |
| Denial of service | A very expensive nested query is rejected, and requests are rate-limited |
| Error messages | Invalid input gives a clear error with no stack trace |
| Schema introspection | Enabled, reasonable for a documented public API |
| CORS | Any origin allowed, reasonable because a token is required |
| Transport | HTTP redirects to HTTPS on the docs page, but HSTS is short (F6) |
| Hidden vote counts | Possibly exposed by the API early in the day (see open questions) |

**Not tested:** access between user accounts, write permissions and the OAuth login flow.
These need test accounts and the owner's permission. I would start with access between
accounts, because that is where a mistake would expose the most data.

## Findings

### F1. Upvote count goes up for logged-out visitors (Medium)

**Steps**

1. While logged out, open `/leaderboard/daily/2025/11/4`.
2. Click the upvote button on any launch.
3. Close the "Sign up to vote" window with Escape.

**Expected:** the count stays the same until a vote is accepted.

**Actual:** the count goes up by one (620 to 621). It stays up when the visitor moves to
another day and back, and resets when the page is reloaded. The browser sent no vote
request.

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

### F8. Voting is hard to use with a keyboard or screen reader (Low)

Upvote buttons are announced only as a number, such as "668". The sign-in window has no
`dialog` role, so it isn't announced as a window.

Keyboard users have a second problem. Pressing Enter on an upvote button opens the sign-in
window, but focus stays on the page behind it. After 40 presses of Tab, focus had still not
reached the window.

A label such as "Upvote Floqer, 668 votes" would fix the first. `role="dialog"` and
`aria-modal="true"` would fix the second. Focus should move into the window when it opens and
return to the button when it closes.

### F9. Impossible leaderboard dates show the wrong ranking (Low)

**Steps:** open `/leaderboard/daily/2025/2/30`.

**Expected:** a "page not found" message, or a redirect to a real date.

**Actual:** the page loads with HTTP 200 and the heading "March 2, 2025", but the list is not
that day's ranking. It shows Wordware, Startup Stash and Slack, all numbered 1. The real
2 March page starts with Chikka. April 31, month 13 and week 60 of 2025 do the same.

**Impact:** a mistyped or badly generated link shows a false ranking under a real date. Each
of these pages also names itself as the canonical URL, so search engines could index it.
Future dates and dates before 2013 are handled correctly, with a clear message.

![February 30 page with every product numbered 1](images/f9-impossible-date.png)

### F10. `aria-label` is misspelled as `area-label` on many buttons (Low)

**Steps:** inspect the vote, share and report buttons under a review on `/topics`.

**Actual:** they have `area-label="Share"` instead of `aria-label="Share"`. Browsers ignore
the misspelled attribute, so icon-only buttons have no name for screen readers. The same
typo is on the homepage and product pages, where most of the buttons also have visible text.

**Fix:** correct the spelling, and the vote label with it. It says "Unvote" even when the
visitor hasn't voted, so fixing only the typo would make screen readers announce the wrong
action.

### F11. "Weekly" link goes to the wrong year in late December (Low)

**Steps**

1. Open `/leaderboard/daily/2025/12/31`.
2. Click **Weekly**.

**Expected:** the week of December 29, 2025, at `/leaderboard/weekly/2026/1`.

**Actual:** the week of December 30, 2024, at `/leaderboard/weekly/2025/1`. December 29, 2025
and December 30, 2024 also link to a week one year too early.

**Impact:** visitors see a ranking from a year earlier. It only affects the last days of
December in some years, so I rated it Low.

**Likely cause:** those days belong to week 1 of the next year, but the link seems to combine
the correct week number with the calendar year. Early January dates work: January 1, 2023
links correctly to week 52 of 2022.

![Weekly page showing December 2024 after clicking from December 2025](images/f11-wrong-year.png)

## Open questions

These need more evidence before they can be called bugs.

- **Does the API reveal hidden votes?** The homepage hid vote counts in an early capture.
  The API returns them for today's posts, but I only checked after the website was showing
  them too. The two should be compared while the website still hides them.
- **Is the "All" list meant to be out of order?** On `/leaderboard/daily/2025/11/4/all`, the
  ranks run 1, 3, 2, 4, 5, 6, 10, 7. It may be sorted by something other than rank, but the
  page doesn't say so.
- **Can pages of results overlap?** Cursors are encoded offsets (`MjA` is base64 for `20`),
  so a ranking change between requests could repeat or skip a post. I did not see it happen.
- **Why did the leaderboard stall?** After one click on "Weekly", the page stayed on the
  daily ranking for 15 seconds, although the server had answered in under a second. Five
  repeat runs passed.

## Other checks with no issue found

| Area | Result |
|---|---|
| Negative `first`, reversed date range | Empty list |
| Posts dated in the future | None returned |
| Leaderboard compared with the API | Same top five on 4 November 2025 |
