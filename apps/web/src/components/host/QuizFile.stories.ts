import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { quiz } from '../game/fixtures.ts';
import QuizFile from './QuizFile.vue';

const meta = {
  title: 'Host/QuizFile',
  component: QuizFile,
  args: { onLoad: fn(), onRemove: fn() },
} satisfies Meta<typeof QuizFile>;

export default meta;
type Story = StoryObj<typeof meta>;

const upload = async (canvasElement: HTMLElement, contents: string) => {
  const input = canvasElement.querySelector<HTMLInputElement>('input[type=file]');
  if (!input) throw new Error('no file input');
  await userEvent.upload(input, new File([contents], 'quiz.json', { type: 'application/json' }));
};

export const NoQuiz: Story = {
  play: async ({ canvasElement, args }) => {
    await upload(
      canvasElement,
      JSON.stringify({ questions: [{ type: 'numbers', question: 'Q', answer: '4' }] }),
    );
    await waitFor(() =>
      expect(args.onLoad).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'quiz.json', position: 0 }),
      ),
    );
  },
};

export const Loaded: Story = {
  args: { quiz },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Remove quiz' }));
    await expect(args.onRemove).toHaveBeenCalledOnce();
  },
};

export const SomeSkipped: Story = {
  args: {
    quiz: { ...quiz, problems: [{ number: 3, reason: 'The answer is missing.' }] },
  },
};

export const Refused: Story = {
  play: async ({ canvasElement, args }) => {
    await upload(canvasElement, 'not json');
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent(
      'That file isn’t valid JSON.',
    );
    await expect(args.onLoad).not.toHaveBeenCalled();
  },
};
