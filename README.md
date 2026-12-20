# Product Hunt QA assignment

API and browser tests for [Product Hunt](https://www.producthunt.com), written in TypeScript
with Bun and Playwright.

- [Test strategy](docs/test-strategy.md)
- [Exploratory testing and security findings](docs/findings.md)

## Setup

You need [Bun](https://bun.com) 1.4 or later and Node.js 22.

```bash
bun install
bunx playwright install --no-shell chromium
cp .env.example .env
```

Then create an app in the
[Product Hunt API dashboard](https://www.producthunt.com/v2/oauth/applications) and paste its
developer token into `.env`.

## Running the tests

```bash
bun run test:api             # API tests
bun run test:e2e             # browser tests, headless
bun run test:e2e:headed      # browser tests in a visible window
bunx playwright show-report  # last browser run, with video and traces
bun run typecheck
```

There are 8 API tests and 8 browser tests. When reading the results:

- Cloudflare sometimes blocks the automated browser. Those tests are skipped with a reason, so
  check the skipped count before trusting a green run.
- On GitHub's servers, Cloudflare blocked all 8 browser tests. The workflow fails when every
  test is skipped, so a run that tested nothing doesn't look like a pass. On my computer, all 8
  passed headless on December 20, 2026.
- One browser test covers a known bug (F1) and is expected to fail. It shows a cross but counts
  as passed.
- The API limit allows about five full runs every 15 minutes.

## Findings

I found [nine issues](docs/findings.md), none of them a serious security problem. The two most
important:

- When a logged-out visitor clicks Upvote, the count goes up even though no vote is saved.
- The API returns 20 posts when asked for 100, with no warning.

## Architecture decisions

- API tests use Bun's test runner and built-in `fetch`, so they need no extra HTTP library.
- Page objects in `tests/e2e/pages` hold the locators. If the site changes, there is one place
  to update.
- Most tests use past launch days, because today's ranking keeps changing.
- The leaderboard tests compare the website with the API instead of relying on fixed product
  names.
- In CI, API tests run on every pull request and every push to `main`. Browser tests are
  started by hand, because they visit a live site I don't own. Both need a `PRODUCT_HUNT_TOKEN`
  repository secret.

## Testing a live site

The tests never log in or post. They click Upvote only while logged out, so no vote is
submitted.

Cloudflare blocked Playwright's default headless browser, so the tests use its full Chromium
build, which usually gets through. It still identifies itself as automated, and I used no
stealth plugins or CAPTCHA solvers.

Product Hunt's [terms](https://www.producthunt.com/legal#terms) restrict scraping and automated
processes, which could include these tests. `robots.txt` also asks crawlers to avoid search
pages, and one test makes a single search. To run the tests regularly, I would ask for
permission or use a staging site.

## With more time

- Test signed-in voting on a staging site.
- Check whether the API reveals vote counts while the website hides them.
- Cover topics, mobile layouts and other browsers.
- Add automated accessibility checks.
- Validate API responses at runtime.
