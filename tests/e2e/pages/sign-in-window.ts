import type { Locator, Page } from '@playwright/test';

export class SignInWindow {
  readonly votePrompt: Locator;
  private readonly window: Locator;

  constructor(private readonly page: Page) {
    // The window has no dialog role, so use the site's own test attribute.
    this.window = page.locator('[data-test="login-screen"]');
    this.votePrompt = this.window.getByText('Sign up to vote');
  }

  provider(name: 'Linkedin' | 'Github' | 'X'): Locator {
    return this.window.getByRole('button', { name: `Sign in with ${name}` });
  }

  async close(): Promise<void> {
    await this.page.keyboard.press('Escape');
  }
}
