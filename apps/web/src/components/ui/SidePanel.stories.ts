import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import BaseButton from './BaseButton.vue';
import SidePanel from './SidePanel.vue';

const onBehind = fn();

const meta = {
  title: 'UI/SidePanel',
  component: SidePanel,
  args: { title: 'Settings' },
  render: (args) => ({
    components: { BaseButton, SidePanel },
    setup: () => ({ args, onBehind }),
    template: `
      <BaseButton variant="secondary" @click="onBehind">Behind</BaseButton>
      <SidePanel v-bind="args">
        <template #trigger><BaseButton>Open</BaseButton></template>
        <p class="p-5">The screen behind still works.</p>
      </SidePanel>`,
  }),
} satisfies Meta<typeof SidePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onBehind.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
    const panel = await screen.findByRole('dialog', { name: 'Settings' });

    await userEvent.click(canvas.getByRole('button', { name: 'Behind' }));
    await expect(onBehind).toHaveBeenCalledOnce();
    await expect(panel).toBeVisible();

    await userEvent.click(within(panel).getByRole('button', { name: 'Close settings' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
    await screen.findByRole('dialog');
  },
};
