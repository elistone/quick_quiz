import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, screen, userEvent, within } from 'storybook/test';
import { teams } from '../game/fixtures.ts';
import HostTeamList from './HostTeamList.vue';

const meta = {
  title: 'Host/HostTeamList',
  component: HostTeamList,
  args: { teams, onAdjust: fn(), onRemove: fn() },
  render: (args) => ({
    components: { HostTeamList },
    setup: () => ({ args }),
    template: '<div class="max-w-sm"><HostTeamList v-bind="args" /></div>',
  }),
} satisfies Meta<typeof HostTeamList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BetweenQuestions: Story = {};
export const WhileAQuestionIsOpen: Story = { args: { answeredTeamIds: ['c', 'a'] } };
export const NoTeams: Story = { args: { teams: [] } };

export const AdjustsAScore: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Adjust The Know-It-Owls’s score' }));
    const dialog = await screen.findByRole('dialog');
    const field = within(dialog).getByLabelText('Points to add');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Apply' }));
    await expect(within(dialog).getByRole('alert')).toHaveTextContent('not 0');

    await userEvent.type(field, '-2');
    await expect(within(dialog).getByText('New score: 7')).toBeVisible();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Apply' }));
    await expect(args.onAdjust).toHaveBeenCalledWith('c', -2);
  },
};

export const RemovesATeam: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Remove The Know-It-Owls' }));
    const dialog = await screen.findByRole('alertdialog');
    await expect(args.onRemove).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove team' }));
    await expect(args.onRemove).toHaveBeenCalledWith('c');
  },
};
