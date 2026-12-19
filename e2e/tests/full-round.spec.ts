import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectAccessible } from './a11y.ts';
import { consoleErrors, hostAGame, joinAs, phone } from './support.ts';

const score = (team: Page) => team.getByTestId('score');
const reveal = (team: Page) => team.getByTestId('reveal');

async function sendQuestion(host: Page, fill: (editor: Locator) => Promise<void>) {
  const editor = host.getByRole('form', { name: 'Next question' });
  await fill(editor);
  await editor.getByLabel('Timer (seconds)').fill('60');
  await editor.getByRole('button', { name: 'Send question' }).click();
}

test('Teams answer, score and see the Leaderboard over a full round', async ({
  page: host,
  browser,
}) => {
  const errors = [consoleErrors(host)];
  const gameCode = await hostAGame(host);

  const rascals = await phone(browser);
  const owls = await phone(browser, 'dark');
  const brains = await phone(browser);
  for (const [team, name] of [
    [rascals, 'Quiz Rascals'],
    [owls, 'The Know-It-Owls'],
    [brains, 'Brainiacs'],
  ] as const) {
    errors.push(consoleErrors(team));
    await team.goto(`/join/${gameCode}`);
    await joinAs(team, name);
    await expect(team.getByTestId('team-name')).toHaveText(name);
  }
  await expect(rascals.getByText('Waiting for the Host to start…')).toBeVisible();

  // Question 1: Letters. The answer letter comes from the Answer Text.
  await sendQuestion(host, async (editor) => {
    await editor.getByLabel('Question', { exact: true }).fill('Who wrote Blowin’ in the Wind?');
    await editor.getByLabel('Answer', { exact: true }).fill('Bob Dylan');
  });
  await expect(rascals.getByText('Who wrote Blowin’ in the Wind?')).toBeVisible();
  await expect(rascals.getByRole('progressbar', { name: 'Time left' })).toBeVisible();
  // Phones never see the answer before the reveal.
  await expect(rascals.locator('body')).not.toContainText('Dylan');
  await expectAccessible(rascals);

  await rascals.getByRole('button', { name: 'B', exact: true }).click();
  await expect(rascals.getByText('Locked in: B')).toBeVisible();
  await expect(rascals.getByRole('button', { name: 'A', exact: true })).toHaveCount(0);
  await owls.getByRole('button', { name: 'D', exact: true }).click();
  await expect(owls.getByText('Locked in: D')).toBeVisible();

  // A phone that refreshes mid-Question sees its own locked-in answer.
  await rascals.reload();
  await expect(rascals.getByText('Locked in: B')).toBeVisible();

  await expect(host.getByText('2 of 3 teams have answered')).toBeVisible();
  await host.getByRole('button', { name: 'Close answers now' }).click();
  await expect(brains.getByText('Time’s up! You didn’t answer this one.')).toBeVisible();
  await host.getByRole('button', { name: 'Reveal the answer' }).click();

  await expect(reveal(rascals)).toContainText('Bob Dylan');
  await expect(reveal(rascals)).toContainText('Correct! +6 points');
  await expect(reveal(rascals)).toContainText('Fastest: You!');
  await expect(reveal(owls)).toContainText('Wrong');
  await expect(reveal(owls)).toContainText('Fastest: Quiz Rascals');
  await expect(reveal(brains)).toContainText('No answer');
  await expect(score(rascals)).toHaveText('6');
  await expect(score(owls)).toHaveText('0');
  await expectAccessible(rascals);
  await expectAccessible(owls);

  // Question 2: Multiple Choice in Evil Mode.
  await host.getByRole('button', { name: 'Next question' }).click();
  await sendQuestion(host, async (editor) => {
    await editor.getByText('Multiple choice', { exact: true }).click();
    await editor.getByLabel('Question', { exact: true }).fill('What is the capital of Norway?');
    for (const [letter, option] of [
      ['A', 'Stockholm'],
      ['B', 'Oslo'],
      ['C', 'Helsinki'],
      ['D', 'Copenhagen'],
    ] as const) {
      await editor.getByRole('textbox', { name: `Option ${letter}` }).fill(option);
    }
    await editor.getByRole('radio', { name: /option B/ }).check();
    await editor.getByRole('checkbox', { name: /Evil Mode/ }).check();
  });

  await expect(owls.getByText('😈 Evil Mode: wrong answers lose points')).toBeVisible();
  await expect(owls.getByRole('button')).toContainText([
    'Stockholm',
    'Oslo',
    'Helsinki',
    'Copenhagen',
  ]);
  await owls.getByRole('button', { name: /Oslo/ }).click();
  await rascals.getByRole('button', { name: /Stockholm/ }).click();
  await expect(rascals.getByText('Locked in: A: Stockholm')).toBeVisible();
  await expect(host.getByText('2 of 3 teams have answered')).toBeVisible();
  await host.getByRole('button', { name: 'Close answers now' }).click();
  await host.getByRole('button', { name: 'Reveal the answer' }).click();

  await expect(reveal(owls)).toContainText('Correct! +6 points');
  await expect(reveal(rascals)).toContainText('Wrong −3 points');
  await expect(reveal(brains)).toContainText('No points');
  await expect(score(rascals)).toHaveText('3');
  await expect(score(owls)).toHaveText('6');

  // The Host shows the Leaderboard; each phone highlights its own Team.
  await host.getByRole('button', { name: 'Show leaderboard' }).click();
  const ownRow = owls.locator('tr[aria-current="true"]');
  await expect(ownRow).toContainText('The Know-It-Owls');
  await expect(ownRow).toContainText('1');
  await expect(rascals.locator('tr[aria-current="true"]')).toContainText('Quiz Rascals');
  await expectAccessible(owls);

  // Ending the Game shows the final Leaderboard everywhere.
  await host.getByRole('button', { name: 'End game' }).click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'End game' }).click();
  for (const team of [rascals, owls, brains]) {
    await expect(team.getByRole('heading', { name: 'Final leaderboard' })).toBeVisible();
  }
  await expect(brains.locator('tr[aria-current="true"]')).toContainText('Brainiacs');
  await expectAccessible(brains);

  expect(errors.flat()).toEqual([]);
});
