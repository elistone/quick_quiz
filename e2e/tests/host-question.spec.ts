import { expect, test } from '@playwright/test';
import { expectAccessible } from './a11y.ts';
import { changeSettings, consoleErrors, endGame, hostAGame, joinAs, phone } from './support.ts';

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
  await changeSettings(host, (panel) =>
    panel.getByRole('textbox', { name: 'Timer (seconds)' }).fill('60'),
  );
  await expect(editor.getByRole('list', { name: 'Settings in use' })).toContainText('60 seconds');
  await editor.getByRole('button', { name: 'Send question' }).click();

  // While Open, the Host sees the answer and can write the next Question.
  const question = host.getByRole('region', { name: 'Question 1' });
  await expect(host.getByRole('heading', { name: 'Question 1', level: 1 })).toBeVisible();
  await expect(question.getByRole('progressbar', { name: 'Time left' })).toBeVisible();
  await expect(question.getByRole('status')).toHaveText('0 of 1 team has answered');
  await expect(question.getByText('The Beatles')).toBeVisible();
  await expect(question.getByRole('row', { name: /Quiz Rascals/ })).toContainText('Thinking…');
  await expect(host.getByRole('button', { name: 'Show leaderboard' })).toBeDisabled();
  await editor.getByLabel('Question', { exact: true }).fill('Who sang Waterloo?');
  await expect(editor.getByRole('button', { name: 'Send question' })).toBeDisabled();
  await expectAccessible(host);

  // When the room can see the screen, answers stay hidden until the reveal.
  await changeSettings(host, (panel) =>
    panel.getByRole('switch', { name: 'Hide answers' }).click(),
  );
  await expect(host.locator('body')).not.toContainText('The Beatles');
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

  // The next Question kept what was typed, and the settings carry over.
  await expect(editor.getByLabel('Question', { exact: true })).toHaveValue('Who sang Waterloo?');
  await expect(editor.getByRole('button', { name: 'Send question' })).toBeEnabled();
  await expect(editor.getByRole('list', { name: 'Settings in use' })).toContainText('60 seconds');

  await endGame(host);
  await expect(host.getByRole('heading', { name: 'Final leaderboard' })).toBeVisible();
  await expect(host.getByRole('row', { name: /Quiz Rascals/ })).toContainText('2');
  await expectAccessible(host);

  expect(hostErrors).toEqual([]);
});
