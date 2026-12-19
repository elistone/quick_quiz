import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import JoinGameForm from './JoinGameForm.vue';

const meta = {
  title: 'Join/JoinGameForm',
  component: JoinGameForm,
  args: { onJoin: fn() },
  decorators: [
    () => ({ template: '<div class="flex min-h-160 max-w-md flex-col"><story /></div>' }),
  ],
} satisfies Meta<typeof JoinGameForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const GameCode: Story = {};
export const TeamName: Story = { args: { initialGameCode: 'BCDF' } };
export const Pending: Story = { args: { initialGameCode: 'BCDF', pending: true } };

export const NotACode: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('Game Code'), 'aeio');
    await expect(canvas.getByRole('alert')).toHaveTextContent('4-letter code');
  },
};

export const JoinsFromTheKeypad: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    for (const letter of 'BCDF') {
      await userEvent.click(canvas.getByRole('button', { name: letter }));
    }
    await userEvent.type(await canvas.findByLabelText('Team name'), '  Quiz   Rascals ');
    await userEvent.click(canvas.getByRole('button', { name: 'Join game' }));
    await expect(args.onJoin).toHaveBeenCalledWith({ gameCode: 'BCDF', teamName: 'Quiz Rascals' });
  },
};

export const SurpriseMe: Story = {
  args: { initialGameCode: 'BCDF' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Surprise me' }));
    await expect(canvas.getByLabelText('Team name')).not.toHaveValue('');
  },
};

export const NameTakenFromServer: Story = {
  args: {
    initialGameCode: 'BCDF',
    serverError: { field: 'teamName', message: 'Another team in this game already has that name.' },
  },
};

export const ServerUnreachable: Story = {
  args: {
    initialGameCode: 'BCDF',
    serverError: { field: 'form', message: 'Can’t reach the quiz server. Check your connection.' },
  },
};
