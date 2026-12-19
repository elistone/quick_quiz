import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { multipleQuestion, teamQuestion } from '../game/fixtures.ts';
import ScoreHeader from './ScoreHeader.vue';
import TeamQuestion from './TeamQuestion.vue';
import TeamRevealCard from './TeamRevealCard.vue';

const meta = {
  title: 'Team/TeamQuestion',
  component: TeamQuestion,
  args: { question: teamQuestion(), msLeft: 9_400, onAnswer: fn() },
  render: (args) => ({
    components: { TeamQuestion },
    setup: () => ({ args }),
    template: '<div class="flex min-h-160 max-w-md flex-col"><TeamQuestion v-bind="args" /></div>',
  }),
} satisfies Meta<typeof TeamQuestion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'B' }));
    await expect(args.onAnswer).toHaveBeenCalledWith('B');
  },
};

export const LockedIn: Story = {
  args: { question: teamQuestion({ yourAnswer: 'B' }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Locked in: B');
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

export const Sending: Story = {
  args: { pending: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'A' })).toBeDisabled();
  },
};

export const SendingAsTimeRunsOut: Story = {
  args: { pending: true, msLeft: 0 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Sending…');
  },
};

export const EvilMultipleChoice: Story = {
  args: { question: multipleQuestion({ yourAnswer: 'B' }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('😈 Evil Mode: wrong answers lose points')).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent('Locked in: B: Oslo');
  },
};

export const ReadAloudNumbers: Story = {
  args: { question: teamQuestion({ answerType: 'numbers', text: '' }) },
};

export const TimeUpWithoutAnswering: Story = {
  args: { question: teamQuestion({ status: 'closed' }), msLeft: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Time’s up!');
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

export const Refused: Story = {
  args: { error: 'Too late: answers for this question have closed.' },
};

const reveal = {
  answerKey: 'B',
  answerText: 'The Beatles',
  outcome: 'correct',
  points: 6,
  fastestTeamName: 'Quiz Rascals',
  youWereFastest: true,
} as const;

const revealBase = {
  render: (args) => ({
    components: { TeamRevealCard },
    setup: () => ({ args }),
    template:
      '<div class="flex min-h-160 max-w-md flex-col p-4"><TeamRevealCard v-bind="args" /></div>',
  }),
} satisfies StoryObj<typeof TeamRevealCard>;

export const RevealFastest: StoryObj<typeof TeamRevealCard> = {
  args: { question: teamQuestion({ status: 'revealed', yourAnswer: 'B' }), reveal },
  ...revealBase,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Correct! +6 points');
    await expect(canvas.getByText('Fastest: You!')).toBeVisible();
  },
};

export const RevealWrongInEvilMode: StoryObj<typeof TeamRevealCard> = {
  ...revealBase,
  args: {
    question: multipleQuestion({ status: 'revealed', yourAnswer: 'A' }),
    reveal: {
      answerKey: 'B',
      answerText: 'Oslo',
      outcome: 'wrong',
      points: -3,
      fastestTeamName: 'The Know-It-Owls',
      youWereFastest: false,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Wrong −3 points');
    await expect(canvas.getByText('A: Stockholm')).toBeVisible();
  },
};

export const RevealNoAnswer: StoryObj<typeof TeamRevealCard> = {
  ...revealBase,
  args: {
    question: teamQuestion({ answerType: 'numbers', status: 'revealed' }),
    reveal: {
      answerKey: '1966',
      answerText: '1966',
      outcome: 'no-answer',
      points: 0,
      fastestTeamName: null,
      youWereFastest: false,
    },
  },
};

const headerBase = {
  render: (args) => ({
    components: { ScoreHeader },
    setup: () => ({ args }),
    template: '<div class="max-w-md bg-stage"><ScoreHeader v-bind="args" /></div>',
  }),
} satisfies StoryObj<typeof ScoreHeader>;

export const Header: StoryObj<typeof ScoreHeader> = {
  args: { name: 'Quiz Rascals', score: 12, rank: 2 },
  ...headerBase,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('2nd')).toBeVisible();
  },
};

export const HeaderLongNameNegativeScore: StoryObj<typeof ScoreHeader> = {
  ...headerBase,
  args: { name: 'Wwwwwwwwwwwwwwwwwwww', score: -3, rank: 23 },
};
