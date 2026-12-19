import { expect, test } from '@playwright/test';
import { expectAccessible } from './a11y.ts';
import { consoleErrors, hostAGame, joinAs, phone } from './support.ts';

const quizFile = (questions: unknown[]) => ({
  name: 'pub-night.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify({ questions })),
});

test('a Host plays a Quiz from a file', async ({ page: host, browser }) => {
  const errors = consoleErrors(host);
  const gameCode = await hostAGame(host);
  const rascals = await phone(browser);
  await rascals.goto(`/join/${gameCode}`);
  await joinAs(rascals, 'Quiz Rascals');

  const file = host.locator('input[type=file]');
  await file.setInputFiles({ ...quizFile([]), buffer: Buffer.from('not json') });
  await expect(host.getByText('That file isn’t valid JSON.')).toBeVisible();

  await file.setInputFiles(
    quizFile([
      { type: 'letters', question: 'Largest land mammal?', answer: 'Elephant' },
      { type: 'numbers', question: 'Broken', answer: 'ten' },
      {
        type: 'multiple',
        question: 'Capital of Norway?',
        options: ['Bergen', 'Oslo'],
        answer: 'B',
      },
    ]),
  );
  await expect(host.getByText('1 question was skipped')).toBeVisible();
  await expect(host.getByText('Question 2 in the file:')).toBeVisible();
  await expectAccessible(host);

  const editor = host.getByRole('form', { name: 'Next question' });
  const picker = host.getByLabel('Question from the quiz');
  await expect(editor.getByLabel('Question', { exact: true })).toHaveValue('Largest land mammal?');
  await expect(editor.getByLabel('Answer letter')).toHaveValue('E');
  await editor.getByRole('button', { name: 'Send question' }).click();
  await rascals.getByRole('button', { name: 'E', exact: true }).click();
  await host.getByRole('button', { name: 'Close answers now' }).click();
  await host.getByRole('button', { name: 'Reveal the answer' }).click();
  await expect(rascals.getByTestId('reveal')).toContainText('Correct!');

  // The next Draft is the Quiz's next Question, and a refresh keeps the place.
  await host.getByRole('button', { name: 'Next question' }).click();
  await expect(picker).toHaveValue('1');
  await host.reload();
  await host.getByRole('button', { name: 'Next question' }).click();
  await expect(picker).toHaveValue('1');
  await expect(host.getByText('pub-night.json: 1 of 2 asked')).toBeVisible();
  await expect(editor.getByRole('textbox', { name: 'Option B' })).toHaveValue('Oslo');

  await picker.selectOption('Write my own');
  await expect(editor.getByLabel('Question', { exact: true })).toHaveValue('');
  await picker.selectOption('Question 2 of 2');
  await editor.getByRole('button', { name: 'Send question' }).click();
  await expect(rascals.getByRole('button', { name: /Oslo/ })).toBeVisible();

  await host.getByRole('button', { name: 'End game' }).click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'End game' }).click();
  await expect(host.getByRole('heading', { name: 'Final leaderboard' })).toBeVisible();
  expect(errors).toEqual([]);
});
