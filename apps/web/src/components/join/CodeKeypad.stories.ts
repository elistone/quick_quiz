import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import CodeKeypad from './CodeKeypad.vue';

const meta = {
  title: 'Join/CodeKeypad',
  component: CodeKeypad,
  args: { full: false, empty: false, onPress: fn(), onDelete: fn() },
  render: (args) => ({
    components: { CodeKeypad },
    setup: () => ({ args }),
    template: '<div class="max-w-md"><CodeKeypad v-bind="args" /></div>',
  }),
} satisfies Meta<typeof CodeKeypad>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PartWay: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'B' }));
    await expect(args.onPress).toHaveBeenCalledWith('B');
    await userEvent.click(canvas.getByRole('button', { name: 'Delete last letter' }));
    await expect(args.onDelete).toHaveBeenCalledOnce();
    await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
  },
};
export const Empty: Story = { args: { empty: true } };
export const Full: Story = { args: { full: true } };
