import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import type { LoadedQuiz } from '@/lib/loaded-quiz.ts';
import QuizPanel from './QuizPanel.vue';

const quiz: LoadedQuiz = {
  name: 'pub-night.json',
  questions: [
    { answerType: 'letters', text: 'Largest land mammal?', answerKey: 'E', answerText: 'Elephant' },
    { answerType: 'numbers', text: 'Legs on a crab?', answerKey: '10' },
    { answerType: 'numbers', text: 'Moons of Mars?', answerKey: '2' },
  ],
  problems: [],
  position: 1,
  asked: [0],
};

const meta = {
  title: 'Host/QuizPanel',
  component: QuizPanel,
  args: { onLoad: fn(), onMove: fn(), onRemove: fn() },
} satisfies Meta<typeof QuizPanel>;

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

export const PartWayThrough: Story = {
  args: { quiz },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Next question in the quiz' }));
    await expect(args.onMove).toHaveBeenCalledWith(2);
    await userEvent.selectOptions(canvas.getByLabelText('Question from the quiz'), 'Write my own');
    await expect(args.onMove).toHaveBeenLastCalledWith(null);
    // The room may be watching: no answers here.
    await expect(canvasElement).not.toHaveTextContent('Elephant');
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
