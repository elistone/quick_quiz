import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { waitFor, expect, fn, screen, userEvent, within } from 'storybook/test';
import {
  lettersSetup,
  multipleSetup,
  numbersSetup,
  questionView,
  teams,
} from '../game/fixtures.ts';
import QuestionPanel from './QuestionPanel.vue';

const results = [
  { teamId: 'c', answer: 'B', outcome: 'correct', points: 6, fastest: true },
  { teamId: 'a', answer: 'B', outcome: 'correct', points: 3, fastest: false },
  { teamId: 'd', answer: 'T', outcome: 'wrong', points: 0, fastest: false },
  { teamId: 'e', answer: null, outcome: 'no-answer', points: 0, fastest: false },
  { teamId: 'b', answer: null, outcome: 'no-answer', points: 0, fastest: false },
] as const;

const meta = {
  title: 'Host/QuestionPanel',
  component: QuestionPanel,
  args: {
    question: questionView(lettersSetup),
    teams,
    msLeft: 9_400,
    onClose: fn(),
    onReveal: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof QuestionPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // The Host sees the answer and what each Team picked, as they come in.
    await expect(canvas.getByText('The Beatles')).toBeVisible();
    await expect(canvas.getByRole('row', { name: /The Know-It-Owls/ })).toHaveTextContent(
      /Fastest\s*B\s*Correct/,
    );
    await expect(canvas.getByRole('row', { name: /Quiz Rascals/ })).toHaveTextContent(/A\s*Wrong/);
    await expect(canvas.getByRole('row', { name: /Brainiacs|Family/ })).toHaveTextContent(
      'Thinking…',
    );
    await expect(canvas.getByRole('status')).toHaveTextContent('2 of 5 teams have answered');

    await userEvent.click(canvas.getByRole('button', { name: 'Close answers now' }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** The room can see the screen: nothing gives the answer away before the reveal. */
export const OpenWithAnswersHidden: Story = {
  args: { hideAnswers: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).not.toHaveTextContent('The Beatles');
    await expect(within(canvasElement).queryByRole('table')).toBeNull();
  },
};

export const OpenMultipleChoiceInEvilMode: Story = {
  args: { question: questionView(multipleSetup) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByText('Correct')).not.toHaveLength(0);
  },
};

export const OpenMultipleChoiceHidden: Story = {
  args: { question: questionView(multipleSetup), hideAnswers: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).not.toHaveTextContent('Correct');
  },
};

export const OpenReadAloud: Story = { args: { question: questionView(numbersSetup) } };

export const Closed: Story = {
  args: { question: questionView(lettersSetup, { status: 'closed' }), hideAnswers: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement).not.toHaveTextContent('The Beatles');

    await userEvent.click(canvas.getByRole('button', { name: 'Cancel question' }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Keep it' }),
    );
    await expect(args.onCancel).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

    await userEvent.click(canvas.getByRole('button', { name: 'Reveal the answer' }));
    await expect(args.onReveal).toHaveBeenCalledOnce();
  },
};

export const Revealed: Story = {
  args: {
    question: questionView(lettersSetup, {
      status: 'revealed',
      results: [...results],
      answeredTeamIds: ['c', 'a', 'd'],
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('The Beatles')).toBeVisible();
    await expect(canvas.getByText('Fastest: The Know-It-Owls')).toBeVisible();
    // Rows stay in the order answers came in, so nothing jumps at the reveal.
    await expect(canvas.getAllByRole('row').map((row) => row.textContent)).toEqual([
      expect.stringContaining('Team'),
      expect.stringContaining('The Know-It-Owls'),
      expect.stringContaining('Quiz Rascals'),
      expect.stringContaining('Family'),
      expect.stringContaining('Les Quizerables'),
      expect.stringContaining('Wwww'),
    ]);
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

export const RevealedMultipleChoice: Story = {
  args: {
    question: questionView(multipleSetup, {
      status: 'revealed',
      results: [
        { teamId: 'a', answer: 'B', outcome: 'correct', points: 6, fastest: true },
        { teamId: 'c', answer: 'A', outcome: 'wrong', points: -3, fastest: false },
      ],
    }),
    teams: teams.filter((team) => team.id === 'a' || team.id === 'c'),
  },
};

export const Cancelled: Story = {
  args: { question: questionView(lettersSetup, { status: 'cancelled', answeredTeamIds: [] }) },
};
