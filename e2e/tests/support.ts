import { devices, expect, type Browser, type Page } from '@playwright/test';

/** A Team's phone: its own browser context, so it has its own storage and rejoin token. */
export async function phone(browser: Browser, colorScheme: 'light' | 'dark' = 'light') {
  const context = await browser.newContext({ ...devices['Pixel 7'], colorScheme });
  return context.newPage();
}

export async function hostAGame(page: Page): Promise<string> {
  await page.goto('/host');
  await page.getByRole('button', { name: 'Create a game' }).click();
  const code = page.getByTestId('game-code');
  await expect(code).toHaveText(/^[A-Z]{4}$/);
  return (await code.textContent())?.trim() ?? '';
}

export async function joinAs(page: Page, teamName: string, gameCode?: string) {
  if (gameCode) await page.getByLabel('Game Code').fill(gameCode);
  await page.getByLabel('Team name').fill(teamName);
  await page.getByRole('button', { name: 'Join game' }).click();
}

/** Collects console errors (including Content-Security-Policy violations) from a page. */
export function consoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}
