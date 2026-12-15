import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, within } from 'storybook/test';
import CountdownBar from './CountdownBar.vue';

const meta = {
  title: 'Game/CountdownBar',
  component: CountdownBar,
  args: { msLeft: 11_200, totalMs: 15_000 },
} satisfies Meta<typeof CountdownBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole('progressbar', { name: 'Time left' });
    await expect(bar).toHaveAttribute('aria-valuetext', '12 seconds left');
  },
};
export const NearlyOut: Story = { args: { msLeft: 3_400 } };
export const TimeUp: Story = { args: { msLeft: 0 } };
