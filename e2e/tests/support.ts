import { devices, expect, type Browser, type Locator, type Page } from '@playwright/test';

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

/** Opens the Host's Settings panel, makes a change and closes it again. */
export async function changeSettings(host: Page, change: (panel: Locator) => Promise<void>) {
  await host.getByRole('button', { name: 'Settings', exact: true }).click();
  const panel = host.getByRole('dialog', { name: 'Settings' });
  await change(panel);
  await panel.getByRole('button', { name: 'Close settings' }).click();
  await expect(panel).toBeHidden();
}

export async function endGame(host: Page) {
  await host.getByRole('button', { name: 'Settings', exact: true }).click();
  await host
    .getByRole('dialog', { name: 'Settings' })
    .getByRole('button', { name: 'End game' })
    .click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'End game' }).click();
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
