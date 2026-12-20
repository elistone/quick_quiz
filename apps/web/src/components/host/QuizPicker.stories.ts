import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { quiz } from '../game/fixtures.ts';
import QuizPicker from './QuizPicker.vue';

const meta = {
  title: 'Host/QuizPicker',
  component: QuizPicker,
  args: { quiz, onMove: fn() },
} satisfies Meta<typeof QuizPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PartWayThrough: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Next question in the quiz' }));
    await expect(args.onMove).toHaveBeenCalledWith(2);
    await userEvent.selectOptions(canvas.getByLabelText('Question from the quiz'), 'Write my own');
    await expect(args.onMove).toHaveBeenLastCalledWith(null);
    // Numbers only: the answers belong to the Draft, which can hide them.
    await expect(canvasElement).not.toHaveTextContent('Elephant');
  },
};
