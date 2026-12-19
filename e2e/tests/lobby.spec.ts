import { expect, test, type Page } from '@playwright/test';
import { expectAccessible } from './a11y.ts';
import { consoleErrors, hostAGame, joinAs, phone } from './support.ts';

const teamItem = (host: Page, name: string) => host.getByRole('listitem').filter({ hasText: name });

test('a Host runs a lobby that Teams join, rejoin and leave', async ({
  page: host,
  browser,
  baseURL,
}) => {
  const hostErrors = consoleErrors(host);
  const gameCode = await hostAGame(host);
  await expect(host.getByText('Waiting for teams to join…')).toBeVisible();
  await expect(host.getByText(`${baseURL ?? ''}/join/${gameCode}`)).toBeVisible();
  await expectAccessible(host);

  // Team one follows the join link; team two types the code in lower case.
  const rascals = await phone(browser);
  const rascalErrors = consoleErrors(rascals);
  await rascals.goto(`/join/${gameCode}`);
  await joinAs(rascals, 'Quiz Rascals');
  await expect(rascals.getByTestId('team-name')).toHaveText('Quiz Rascals');
  await expectAccessible(rascals);

  const owls = await phone(browser, 'dark');
  await owls.goto('/join');
  await joinAs(owls, 'quiz rascals', gameCode.toLowerCase());
  await expect(owls.getByText('Another team in this game already has that name.')).toBeVisible();
  await expectAccessible(owls);
  await joinAs(owls, 'The Know-It-Owls');
  await expect(owls.getByTestId('team-name')).toHaveText('The Know-It-Owls');

  await expect(host.getByRole('heading', { name: 'Teams (2)' })).toBeVisible();
  await expect(teamItem(host, 'Quiz Rascals')).toBeVisible();
  await expect(teamItem(host, 'The Know-It-Owls')).toBeVisible();
  await expectAccessible(host);

  // A refresh puts the Team straight back in.
  await rascals.reload();
  await expect(rascals.getByTestId('team-name')).toHaveText('Quiz Rascals');

  // A phone that goes away shows as away; the Host's own refresh keeps the lobby.
  await owls.context().close();
  await expect(teamItem(host, 'The Know-It-Owls')).toContainText('away');
  await host.reload();
  await expect(host.getByTestId('game-code')).toHaveText(gameCode);
  await expect(teamItem(host, 'The Know-It-Owls')).toContainText('away');

  // Ending the Game reaches every Team and forgets their session.
  await host.getByRole('button', { name: 'End game' }).click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'End game' }).click();
  await expect(host.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await expect(rascals.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await rascals.reload();
  await expect(rascals).toHaveURL(/\/join$/);

  expect(hostErrors).toEqual([]);
  expect(rascalErrors).toEqual([]);
});

test('a Team can leave and come back, and the Host can remove it', async ({
  page: host,
  browser,
}) => {
  const gameCode = await hostAGame(host);
  const rascals = await phone(browser);
  await rascals.goto(`/join/${gameCode}`);
  await joinAs(rascals, 'Quiz Rascals');
  await expect(teamItem(host, 'Quiz Rascals')).toBeVisible();
  await host.getByRole('button', { name: 'Adjust Quiz Rascals’s score' }).click();
  await host.getByRole('dialog').getByLabel('Points to add').fill('4');
  await host.getByRole('dialog').getByRole('button', { name: 'Apply' }).click();
  await expect(rascals.getByTestId('score')).toHaveText('4');

  // Leaving is in the menu, with what it means; the same name on the same phone gets the Score back.
  await rascals.getByRole('button', { name: 'Menu' }).click();
  await expectAccessible(rascals);
  await rascals.getByRole('dialog').getByRole('button', { name: 'Leave game' }).click();
  await expect(teamItem(host, 'Quiz Rascals')).toContainText('away');
  await joinAs(rascals, 'quiz rascals', gameCode);
  await expect(rascals.getByTestId('team-name')).toHaveText('Quiz Rascals');
  await expect(rascals.getByTestId('score')).toHaveText('4');

  // Removing a Team tells its phone and frees the name.
  await host.getByRole('button', { name: 'Remove Quiz Rascals' }).click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'Remove team' }).click();
  await expect(rascals.getByRole('heading', { name: 'You’re out of the game' })).toBeVisible();
  await expect(host.getByText('Waiting for teams to join…')).toBeVisible();
  await expectAccessible(rascals);
  await rascals.getByRole('link', { name: 'Join a game' }).click();
  await joinAs(rascals, 'Quiz Rascals', gameCode);
  await expect(rascals.getByTestId('score')).toHaveText('0');

  await host.getByRole('button', { name: 'End game' }).click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'End game' }).click();
  await expect(rascals.getByRole('heading', { name: 'Game over' })).toBeVisible();
});

test('joining a Game that does not exist explains what to do', async ({ browser }) => {
  const team = await phone(browser);
  await team.goto('/join/ZZZZ');
  await joinAs(team, 'Lost Souls');

  await expect(
    team.getByText('No game with that code is running.', { exact: false }),
  ).toBeVisible();
});

test('the start page is accessible in light and dark mode', async ({ browser }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    const page = await phone(browser, colorScheme);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Quick Quiz', level: 1 })).toBeVisible();
    await expectAccessible(page);
  }
});

test('the server is healthy and serves app routes', async ({ request }) => {
  expect((await request.get('/healthz')).ok()).toBe(true);
  const page = await request.get('/join/BCDF');
  expect(page.ok()).toBe(true);
  expect(page.headers()['content-security-policy']).toContain("default-src 'self'");
});
