# Exploratory testing and security findings

I tested the Product Hunt website and GraphQL API from December 18 to 20, 2026. I found nine
issues, none of them a serious security problem. I would fix F1 first, because it misleads
people about whether their vote counted.

| ID | Finding | Severity |
|---|---|---|
| F1 | Logged-out upvotes appear to count | Medium |
| F2 | API returns 20 posts when asked for 100 | Medium |
| F3 | "Weekly" link opens the wrong year in late December | Low |
| F4 | Impossible dates show a false ranking | Low |
| F5 | Voting is hard to use without a mouse or with a screen reader | Low |
| F6 | `post(id:)` also accepts a slug | Low |
| F7 | API Explorer link is dead | Low |
| F8 | Small API queries cost more than expected | Low |
| F9 | Security headers and contact details are incomplete | Low |

## What I tested

The website in a desktop browser, logged out: homepage, search, leaderboards, voting, product
pages and topics. The API with read-only queries and my own developer token.

I did not test signed-in features, mobile layouts or performance under load.

## Bugs

### F1. Logged-out upvotes appear to count

1. While logged out, open `/leaderboard/daily/2025/11/4`.
2. Click the upvote button on any launch.
3. Press Escape to close the "Sign up to vote" window.

The count goes up by one, for example from 620 to 621, and stays there after the window
closes. It should not change until a vote is accepted. The browser sends no vote request, and
reloading the page brings back the real count.

Visitors can leave thinking they voted. Makers lose votes and Product Hunt loses sign-ups.

Automated in `tests/e2e/voting.spec.ts`.

### F2. API returns 20 posts when asked for 100

```graphql
{ posts(first: 100) { pageInfo { hasNextPage } edges { node { id } } } }
```

This returns 20 posts and no error. I found no mention of a limit on the docs home page or the
query reference page. `hasNextPage` is `true`, but a client that doesn't check it will miss
data without knowing.

Either document the limit or return an error above it.

### F3. "Weekly" link opens the wrong year in late December

1. Open `/leaderboard/daily/2025/12/31`.
2. Click **Weekly**.

This opens the week of December 30, 2024. It should open the week of December 29, 2025.

Those days belong to week 1 of 2026, but the link goes to week 1 of 2025. It seems to combine
the right week number with the calendar year. December 30, 2024 has the same problem. Early
January dates are fine.

![The weekly page for December 30, 2024](images/weekly-wrong-year.png)

### F4. Impossible dates show a false ranking

Open `/leaderboard/daily/2025/2/30`. The heading says "March 2, 2025", but the products are not
from that day, and every one is ranked number 1. I would expect a "page not found" message.

April 31, month 13 and week 60 behave the same way. These pages also give their own address as
the canonical URL, so search engines could index them.

![The page for February 30, with every product ranked 1](images/february-30.png)

### F5. Voting is hard to use without a mouse or with a screen reader

- Pressing Enter on an upvote button opens the sign-in window, but keyboard focus stays on the
  page behind it. It had not reached the window after 40 presses of Tab.
- The sign-in window has no `dialog` role, so screen readers don't announce it.
- Leaderboard upvote buttons are announced only as a number, such as "668".
- Vote, share and report buttons on reviews use `area-label` instead of `aria-label`, so
  browsers ignore the label. The vote label also says "Unvote" before the visitor has voted.
- The X and LinkedIn links in the footer have no label.

### F6. `post(id:)` also accepts a slug

`post(id: "abc")` returns post `128802`, whose slug is `abc`. There is a separate `slug`
argument, so this should return `null` or an error. As it is, a wrong ID can return an
unrelated post.

### F7. API Explorer link is dead

The **API Explorer** link in the [API docs](https://api.producthunt.com/v2/docs) goes to a
Heroku address that returns "No such app". Developers lose the documented way to try queries.

Someone else taking over the address looks unlikely, because Heroku now
[adds random characters](https://devcenter.heroku.com/changelog-items/2597) to new ones. I did
not try it.

### F8. Small API queries cost more than expected

The docs say a query's cost depends on the fields requested. All four small queries I measured
cost 100 points, even `{ viewer { __typename } }`. With 6,250 points per 15 minutes, that
allows about 62 requests. The docs should state the minimum cost.

### F9. Security headers and contact details are incomplete

- The HSTS header asks for preloading but lasts 30 days. Browser preload lists require a year.
- The API docs page has no Content Security Policy.
- Neither domain has a `security.txt` file, so researchers have no standard place to find a
  security contact.

## Security checks

I found no way to read private data, or to use the API without a valid token.

| Check | Result |
|---|---|
| Missing or invalid token | Rejected with a 401 |
| Personal data | No email field on the `User` type |
| Very expensive query | Rejected |
| Invalid input | Clear error, no stack trace |
| Schema introspection | Enabled, which is fine for a public, documented API |
| CORS | Any site allowed, which is fine because a token is required |

I did not test access between user accounts, write permissions or the OAuth login flow. They
need test accounts and the owner's permission. Access between accounts would come first, since
a mistake there could expose the most data.

## Open questions

- **Does the API reveal hidden votes?** The homepage hides vote counts for part of the day. I
  need to query the API during that time to see if it shows them.
- **Is the "All" leaderboard meant to be out of order?** For November 4, 2025, the ranks run 1,
  3, 2, 4, 5, 6, 10, 7.
- **Can API pages overlap?** Cursors are offsets, so a ranking change between requests could
  repeat or skip a post. I did not see it happen.
- **Why did the leaderboard stall once?** After clicking "Weekly", the daily ranking stayed on
  screen for 15 seconds. Five more tries worked.

## Testing a live site

I stayed logged out, submitted no votes and did no load testing. Product Hunt's terms restrict
scraping and automated processes, so I kept the browser tests few and they run in CI only when
started by hand.

Early on, I viewed a few pages with a browser that did not identify itself as automated. I
stopped using it on the main site when I noticed.
