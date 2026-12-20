import { Music } from '@lucide/vue';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ref } from 'vue';
import SwitchRow from './SwitchRow.vue';

const meta = {
  title: 'UI/SwitchRow',
  component: SwitchRow,
  args: { modelValue: false, label: 'Thinking music', hint: 'While a question is open.' },
  render: (args) => ({
    components: { SwitchRow },
    setup: () => ({ args, on: ref(false) }),
    template: '<div class="max-w-sm"><SwitchRow v-bind="args" v-model="on" /></div>',
  }),
} satisfies Meta<typeof SwitchRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch', { name: 'Thinking music' });
    await userEvent.click(canvas.getByText('Thinking music'));
    await expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    await expect(toggle).not.toBeChecked();
  },
};
export const On: Story = { args: { modelValue: true, icon: Music } };
export const Disabled: Story = { args: { disabled: true } };
