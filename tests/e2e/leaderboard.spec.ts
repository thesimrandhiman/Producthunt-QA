import { test, expect } from '@playwright/test';
import { fetchDailyRanking } from '../api/daily-ranking';
import { HomePage } from './pages/home-page';
import { LeaderboardPage } from './pages/leaderboard-page';

test.describe('Leaderboard', () => {
  test('ranks a past day in the same order as the API', async ({ page }) => {
    const leaderboard = new LeaderboardPage(page);
    await leaderboard.openDay('2025/11/4');

    // Launch days start at midnight Pacific time, which is 08:00 UTC in November.
    const names = await fetchDailyRanking({
      from: '2025-11-04T08:00:00Z',
      to: '2025-11-05T08:00:00Z',
      count: 5,
    });

    expect(names).toHaveLength(5);
    const ranked = names.map((name, index) => `${index + 1}. ${name}`);
    const shown = await leaderboard.launchLinks.allInnerTexts();
    expect(shown.slice(0, 5)).toEqual(ranked);
  });

  test('shows a different ranking when the visitor picks another day', async ({
    page,
  }) => {
    const leaderboard = new LeaderboardPage(page);
    const winner = leaderboard.launch(1).link;
    await leaderboard.openDay('2025/11/4');
    await expect(leaderboard.heading).toContainText('November 4, 2025');
    const previousWinner = await winner.innerText();

    await leaderboard.chooseDayOfMonth(5);

    await expect(page).toHaveURL(/\/leaderboard\/daily\/2025\/11\/5/);
    await expect(leaderboard.heading).toContainText('November 5, 2025');
    await expect(winner).toBeVisible();
    await expect(winner).not.toHaveText(previousWinner);
  });

  test('goes from the homepage to the daily, weekly and monthly rankings', async ({
    page,
  }) => {
    const home = new HomePage(page);
    const leaderboard = new LeaderboardPage(page);
    const winner = leaderboard.launch(1).link;
    await home.open();

    await home.openDailyLeaderboard();
    await expect(page).toHaveURL(/\/leaderboard\/daily\//);
    await expect(leaderboard.heading).toContainText(/\w+ \d{1,2}, \d{4}/);
    await expect(winner).toBeVisible();

    await leaderboard.choosePeriod('Weekly');
    await expect(page).toHaveURL(/\/leaderboard\/weekly\//);
    await expect(leaderboard.heading).toContainText(/week of/i);
    await expect(winner).toBeVisible();

    await leaderboard.choosePeriod('Monthly');
    await expect(page).toHaveURL(/\/leaderboard\/monthly\//);
    await expect(leaderboard.heading).toContainText(/[A-Z][a-z]+,? \d{4}/);
    await expect(winner).toBeVisible();
  });
});
