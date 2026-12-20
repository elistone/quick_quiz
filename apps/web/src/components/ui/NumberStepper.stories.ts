import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ref } from 'vue';
import NumberStepper from './NumberStepper.vue';

const meta = {
  title: 'UI/NumberStepper',
  component: NumberStepper,
  args: {
    modelValue: '15',
    label: 'Timer (seconds)',
    hint: '5 to 120.',
    min: 5,
    max: 120,
    step: 5,
  },
  render: (args) => ({
    components: { NumberStepper },
    setup: () => ({ args, value: ref('15') }),
    template: '<div class="max-w-sm"><NumberStepper v-bind="args" v-model="value" /></div>',
  }),
} satisfies Meta<typeof NumberStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Steps: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Timer (seconds)' });
    await userEvent.click(canvas.getByRole('button', { name: 'Increase Timer (seconds)' }));
    await expect(field).toHaveValue('20');

    // Stops at the ends, even from a number typed in between.
    await userEvent.clear(field);
    await userEvent.type(field, '7');
    await userEvent.click(canvas.getByRole('button', { name: 'Decrease Timer (seconds)' }));
    await expect(field).toHaveValue('5');
    await expect(canvas.getByRole('button', { name: 'Decrease Timer (seconds)' })).toBeDisabled();
  },
};
export const WithAnError: Story = {
  args: { modelValue: '500', error: 'Enter 5 to 120 seconds.' },
};
