import { test, expect } from '@playwright/test';
import { fetchDailyRanking } from '../api/daily-ranking';
import { HomePage } from './pages/home-page';
import { LeaderboardPage } from './pages/leaderboard-page';

// Launch days start at midnight Pacific time, which is 08:00 UTC in November.
const NOVEMBER_4 = { from: '2025-11-04T08:00:00Z', to: '2025-11-05T08:00:00Z' };
const NOVEMBER_5 = { from: '2025-11-05T08:00:00Z', to: '2025-11-06T08:00:00Z' };

test.describe('Leaderboard', () => {
  test('ranks a past day in the same order as the API', async ({ page }) => {
    const leaderboard = new LeaderboardPage(page);
    await leaderboard.openDay('2025/11/4');

    const names = await fetchDailyRanking({ ...NOVEMBER_4, count: 5 });

    expect(names).toHaveLength(5);
    const ranked = names.map((name, index) => `${index + 1}. ${name}`);
    // Retries until the list has loaded, because allInnerTexts() doesn't wait.
    await expect(async () => {
      const shown = await leaderboard.launchLinks.allInnerTexts();
      expect(shown.slice(0, 5)).toEqual(ranked);
    }).toPass({ timeout: 15_000 });
  });

  test('shows the right winner when the visitor picks another day', async ({
    page,
  }) => {
    const leaderboard = new LeaderboardPage(page);
    const winner = leaderboard.launch(1).link;
    await leaderboard.openDay('2025/11/4');
    await expect(leaderboard.heading).toContainText('November 4, 2025');

    await leaderboard.chooseDayOfMonth(5);

    await expect(page).toHaveURL(/\/leaderboard\/daily\/2025\/11\/5/);
    await expect(leaderboard.heading).toContainText('November 5, 2025');
    const [expectedWinner] = await fetchDailyRanking({ ...NOVEMBER_5, count: 1 });
    expect(expectedWinner).toBeDefined();
    await expect(winner).toHaveText(`1. ${expectedWinner}`);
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
