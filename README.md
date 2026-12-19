# Product Hunt QA assignment

API and browser tests for [Product Hunt](https://www.producthunt.com), written in
TypeScript with Bun and Playwright.

- [Test strategy](docs/test-strategy.md)
- [Exploratory and security findings](docs/findings.md)

## Setup

Requires [Bun](https://bun.com) 1.4+ and Node.js 22, which Playwright runs on.

```bash
bun install
bunx playwright install --no-shell chromium
cp .env.example .env
```

Create an app in the
[Product Hunt API dashboard](https://www.producthunt.com/v2/oauth/applications) and paste
its developer token into `.env`.

## Running the tests

```bash
bun run test:api            # 8 API tests
bun run test:e2e            # 8 browser tests, headless
bun run test:e2e:headed     # same tests in a visible browser
bunx playwright show-report # last browser run, with video and traces
bun run typecheck
```

Cloudflare sometimes blocks the automated browser. Those tests are skipped with a reason,
so check the skipped count before trusting a green run.

One browser test is marked as an expected failure because it covers a known bug (F1). It
will start failing when the bug is fixed.

The API allows about five full runs every 15 minutes. After that, tests fail with a
message saying when the limit resets.

## Findings

I found no serious security issues. Two of the [eleven findings](docs/findings.md) are
rated Medium:

- When a logged-out visitor clicks Upvote, the count goes up even though no vote is saved.
- The API returns at most 20 posts per request, even when asked for 100, and gives no
  warning.

## Design decisions

**Bun's test runner and `fetch` for the API tests.** They need no extra dependencies. The
client returns API errors instead of throwing them, so tests can check failures too.

**Page objects for the browser tests.** Locators live in `tests/e2e/pages`, so a change to
the site means a change in one place.

**Past launch days as test data.** Today's ranking changes constantly. A finished day
should not. Only the homepage tests use live data.

**API data to check the website.** The ranking test compares the top five on the page with
the API, so its product names aren't hard-coded.

**Browser tests run manually in CI.** API tests run on every pull request and push to
`main`. The browser tests visit a live site I don't own, so someone has to start them.
Both workflows need a `PRODUCT_HUNT_TOKEN` repository secret.

## Testing a live site responsibly

The tests never log in or post. They click Upvote only while logged out, so no vote is
submitted. They use no stealth plugins or CAPTCHA solvers.

Cloudflare blocked Playwright's default headless browser, so the tests use its full
Chromium build, which usually gets through and still identifies itself as automated.

Product Hunt's [terms](https://www.producthunt.com/legal#terms) restrict scraping and
automated processes, which could include these browser tests. I kept them few and manual.
To run them regularly, I would ask for permission or a staging environment. One test makes
a single search, although `robots.txt` asks crawlers not to visit search pages.

## With more time

- Test voting, undoing a vote and other signed-in journeys on a staging site. On the live
  site, automated votes would change real rankings.
- Check whether the API exposes vote counts while the website hides them.
- Cover topics, mobile layouts and other browsers.
- Add automated accessibility checks.
- Validate API responses at runtime.
