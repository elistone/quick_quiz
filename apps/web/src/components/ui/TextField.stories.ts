import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { ref } from 'vue';
import TextField from './TextField.vue';

const meta = {
  title: 'UI/TextField',
  component: TextField,
  args: { label: 'Team name', modelValue: '' },
  render: (args) => ({
    components: { TextField },
    setup: () => ({ args, value: ref((args as { modelValue?: string }).modelValue ?? '') }),
    template: '<TextField v-bind="args" v-model="value" />',
  }),
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithHint: Story = { args: { hint: "This is how you'll appear on the scoreboard." } };
export const WithError: Story = {
  args: { modelValue: 'ABCD', label: 'Game Code', error: 'Enter the 4-letter code.' },
};
