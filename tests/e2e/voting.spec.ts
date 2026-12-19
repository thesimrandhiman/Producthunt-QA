import { test, expect } from '@playwright/test';
import { LeaderboardPage } from './pages/leaderboard-page';
import { SignInWindow } from './pages/sign-in-window';

// A finished day, so real votes are unlikely to change the count during a test.
const PAST_DAY = '2025/11/4';

test.describe('Voting while logged out', () => {
  test('asks the visitor to sign in and does not save the vote', async ({
    page,
  }) => {
    const leaderboard = new LeaderboardPage(page);
    const signIn = new SignInWindow(page);
    const { voteButton } = leaderboard.launch(1);
    await leaderboard.openDay(PAST_DAY);
    const votesBefore = await voteButton.innerText();

    await voteButton.click();

    await expect(signIn.votePrompt).toBeVisible();
    await expect(signIn.provider('Linkedin')).toBeVisible();
    await expect(signIn.provider('Github')).toBeVisible();
    await expect(signIn.provider('X')).toBeVisible();

    await leaderboard.openDay(PAST_DAY);
    await expect(voteButton).toHaveText(votesBefore);
  });

  test('does not show a vote that was never cast', async ({ page }) => {
    const leaderboard = new LeaderboardPage(page);
    const signIn = new SignInWindow(page);
    const { voteButton } = leaderboard.launch(1);
    await leaderboard.openDay(PAST_DAY);
    const votesBefore = await voteButton.innerText();

    await voteButton.click();
    await expect(signIn.votePrompt).toBeVisible();
    await signIn.close();
    await expect(signIn.votePrompt).toBeHidden();

    // Known bug F1 in docs/findings.md. Only the check below is expected to fail,
    // so a problem in the steps above still fails the test. Once the bug is fixed,
    // Playwright fails this test as a reminder to remove this line.
    test.fail();
    await expect(voteButton).toHaveText(votesBefore, { timeout: 3_000 });
  });
});
