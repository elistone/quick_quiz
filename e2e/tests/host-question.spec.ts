import { expect, test } from '@playwright/test';
import { expectAccessible } from './a11y.ts';
import { consoleErrors, hostAGame, joinAs, phone } from './support.ts';

test('a Host sets up, closes, reveals and scores a Question', async ({ page: host, browser }) => {
  const hostErrors = consoleErrors(host);
  const gameCode = await hostAGame(host);
  const rascals = await phone(browser);
  await rascals.goto(`/join/${gameCode}`);
  await joinAs(rascals, 'Quiz Rascals');
  await expect(host.getByRole('heading', { name: 'Teams (1)' })).toBeVisible();

  // A half-typed Draft survives a refresh of the Host Screen.
  const editor = host.getByRole('form', { name: 'Next question' });
  await editor.getByLabel('Question', { exact: true }).fill('Which band recorded Help!?');
  await editor.getByLabel('Answer', { exact: true }).fill('The Beatles');
  await expect(editor.getByLabel('Answer letter')).toHaveValue('T');
  await host.reload();
  await expect(editor.getByLabel('Answer', { exact: true })).toHaveValue('The Beatles');
  await expectAccessible(host);

  await editor.getByLabel('Answer letter').fill('B');
  await editor.getByLabel('Timer (seconds)').fill('60');
  await editor.getByRole('button', { name: 'Send question' }).click();

  // While Open, the room sees who has answered but never the answer.
  const question = host.getByRole('region', { name: 'Question 1' });
  await expect(host.getByRole('heading', { name: 'Question 1', level: 1 })).toBeVisible();
  await expect(question.getByRole('progressbar', { name: 'Time left' })).toBeVisible();
  await expect(question.getByRole('status')).toHaveText('0 of 1 team has answered');
  await expect(host.locator('body')).not.toContainText('The Beatles');
  await expect(host.getByRole('button', { name: 'Show leaderboard' })).toBeDisabled();
  await expectAccessible(host);

  await question.getByRole('button', { name: 'Close answers now' }).click();
  await expect(question.getByText('Time’s up! Answers are closed.')).toBeVisible();
  await expect(host.locator('body')).not.toContainText('The Beatles');

  await question.getByRole('button', { name: 'Reveal the answer' }).click();
  await expect(question.getByText('The Beatles')).toBeVisible();
  await expect(question.getByRole('row', { name: /Quiz Rascals/ })).toContainText('No answer');
  await expectAccessible(host);

  // Mistakes are fixed with a Score Adjustment.
  await host.getByRole('button', { name: 'Adjust Quiz Rascals’s score' }).click();
  const dialog = host.getByRole('dialog');
  await dialog.getByLabel('Points to add').fill('2');
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await expect(host.getByRole('listitem').filter({ hasText: 'Quiz Rascals' })).toContainText(
    '2 points',
  );

  await host.getByRole('button', { name: 'Show leaderboard' }).click();
  await expect(host.getByRole('heading', { name: 'Leaderboard', level: 1 })).toBeVisible();
  await host.getByRole('button', { name: 'Hide leaderboard' }).click();

  // The next Draft keeps the last Question's settings.
  await question.getByRole('button', { name: 'Next question' }).click();
  await expect(editor.getByLabel('Timer (seconds)')).toHaveValue('60');
  await expect(editor.getByLabel('Answer', { exact: true })).toHaveValue('');

  await host.getByRole('button', { name: 'End game' }).click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'End game' }).click();
  await expect(host.getByRole('heading', { name: 'Final leaderboard' })).toBeVisible();
  await expect(host.getByRole('row', { name: /Quiz Rascals/ })).toContainText('2');
  await expectAccessible(host);

  expect(hostErrors).toEqual([]);
});
