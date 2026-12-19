import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, userEvent, within } from 'storybook/test';
import MusicToggle from './MusicToggle.vue';

const meta = {
  title: 'UI/MusicToggle',
  component: MusicToggle,
  render: () => ({
    components: { MusicToggle },
    template: '<div class="inline-block bg-stage"><MusicToggle /></div>',
  }),
} satisfies Meta<typeof MusicToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Toggles: Story = {
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole('button', { name: 'Thinking music' });
    const before = toggle.getAttribute('aria-pressed') ?? '';
    await userEvent.click(toggle);
    await expect(toggle).not.toHaveAttribute('aria-pressed', before);
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-pressed', before);
  },
};
