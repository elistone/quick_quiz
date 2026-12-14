import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import JoinGameForm from './JoinGameForm.vue';

const meta = {
  title: 'Join/JoinGameForm',
  component: JoinGameForm,
  args: { onJoin: fn() },
  decorators: [() => ({ template: '<div class="max-w-md"><story /></div>' })],
} satisfies Meta<typeof JoinGameForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const FromJoinLink: Story = { args: { initialGameCode: 'BCDF' } };

export const Pending: Story = { args: { initialGameCode: 'BCDF', pending: true } };

export const ShowsErrors: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Join game' }));

    await expect(canvas.getAllByRole('alert')).toHaveLength(2);
    await expect(args.onJoin).not.toHaveBeenCalled();
  },
};

export const JoinsWithNormalizedInput: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('Game Code'), 'bcdf');
    await userEvent.type(canvas.getByLabelText('Team name'), '  Quiz   Rascals ');
    await userEvent.click(canvas.getByRole('button', { name: 'Join game' }));

    await expect(args.onJoin).toHaveBeenCalledWith({ gameCode: 'BCDF', teamName: 'Quiz Rascals' });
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
