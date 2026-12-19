import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { waitFor, expect, fn, screen, userEvent, within } from 'storybook/test';
import BaseButton from './BaseButton.vue';
import ConfirmDialog from './ConfirmDialog.vue';

const meta = {
  title: 'UI/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    title: 'End this game?',
    description: 'Every team will be told the game is over, and nobody can rejoin it.',
    confirmLabel: 'End game',
    onConfirm: fn(),
  },
  render: (args) => ({
    components: { ConfirmDialog, BaseButton },
    setup: () => ({ args }),
    template: `
      <ConfirmDialog v-bind="args">
        <template #trigger><BaseButton variant="secondary">End game</BaseButton></template>
      </ConfirmDialog>`,
  }),
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const ConfirmsOnlyWhenAsked: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'End game' }));
    const dialog = await screen.findByRole('alertdialog');
    await expect(dialog).toHaveAccessibleName('End this game?');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await expect(args.onConfirm).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

    await userEvent.click(canvas.getByRole('button', { name: 'End game' }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'End game' }),
    );
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
};
