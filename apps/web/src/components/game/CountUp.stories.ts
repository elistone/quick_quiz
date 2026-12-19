import type { Meta, StoryObj } from '@storybook/vue3-vite';
import CountUp from './CountUp.vue';

const meta = {
  title: 'Game/CountUp',
  component: CountUp,
  args: { value: 12 },
} satisfies Meta<typeof CountUp>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Change `value` in the controls to see it count. */
export const Default: Story = {};
