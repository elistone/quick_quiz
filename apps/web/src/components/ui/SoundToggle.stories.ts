import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, userEvent, within } from 'storybook/test';
import SoundToggle from './SoundToggle.vue';

const meta = {
  title: 'UI/SoundToggle',
  component: SoundToggle,
  render: () => ({
    components: { SoundToggle },
    template: '<div class="inline-block bg-stage"><SoundToggle /></div>',
  }),
} satisfies Meta<typeof SoundToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Toggles: Story = {
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole('button', { name: 'Sound' });
    const before = toggle.getAttribute('aria-pressed') ?? '';
    await userEvent.click(toggle);
    await expect(toggle).not.toHaveAttribute('aria-pressed', before);
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-pressed', before);
  },
};
