import { DEFAULT_QUESTION_SETTINGS } from '@quick-quiz/game';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { newDraft } from '@/lib/question-draft.ts';
import QuestionEditor from './QuestionEditor.vue';

const meta = {
  title: 'Host/QuestionEditor',
  component: QuestionEditor,
  args: {
    draft: newDraft(DEFAULT_QUESTION_SETTINGS),
    onSend: fn(),
    onChange: fn(),
    onDiscard: fn(),
  },
} satisfies Meta<typeof QuestionEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NewLettersQuestion: Story = {};

export const FillsTheLetterFromTheAnswer: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('Question'), 'Who recorded Help!?');
    await userEvent.type(canvas.getByLabelText('Answer'), 'The Beatles');
    await expect(canvas.getByLabelText('Answer letter')).toHaveValue('T');

    // The Host can pick a different letter; it then stays put.
    await userEvent.clear(canvas.getByLabelText('Answer letter'));
    await userEvent.type(canvas.getByLabelText('Answer letter'), 'b');
    await userEvent.type(canvas.getByLabelText('Answer'), '!');
    await expect(canvas.getByLabelText('Answer letter')).toHaveValue('B');

    await userEvent.click(canvas.getByRole('button', { name: 'Send question' }));
    await expect(args.onSend).toHaveBeenCalledWith({
      answerType: 'letters',
      text: 'Who recorded Help!?',
      answerKey: 'B',
      answerText: 'The Beatles!',
      points: 3,
      fastestBonus: 3,
      timerSeconds: 15,
      evilMode: false,
    });
  },
};

export const ExplainsWhatIsMissing: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.clear(canvas.getByLabelText('Timer (seconds)'));
    await userEvent.type(canvas.getByLabelText('Timer (seconds)'), '500');
    await userEvent.click(canvas.getByRole('button', { name: 'Send question' }));

    await expect(args.onSend).not.toHaveBeenCalled();
    await expect(canvas.getByLabelText('Answer')).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByLabelText('Timer (seconds)')).toHaveAccessibleDescription(
      /5 to 120 seconds/,
    );
  },
};

export const MultipleChoice: Story = {
  args: {
    draft: {
      ...newDraft({ ...DEFAULT_QUESTION_SETTINGS, evilMode: true }, 'multiple'),
      text: 'What is the capital of Norway?',
      options: ['Stockholm', 'Oslo', 'Helsinki', 'Copenhagen'],
      correctOption: 1,
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Remove option A' }));
    await expect(canvas.getByLabelText('Option A')).toHaveValue('Oslo');
    await expect(canvas.getByRole('radio', { name: /option A/ })).toBeChecked();

    await userEvent.click(canvas.getByRole('button', { name: 'Send question' }));
    await expect(args.onSend).toHaveBeenCalledWith(
      expect.objectContaining({
        answerType: 'multiple',
        options: ['Oslo', 'Helsinki', 'Copenhagen'],
        answerKey: 'A',
        evilMode: true,
      }),
    );
  },
};

export const Numbers: Story = {
  args: { draft: { ...newDraft(DEFAULT_QUESTION_SETTINGS, 'numbers'), number: '1966' } },
};

export const RefusedByTheServer: Story = {
  args: { serverError: 'Reveal or cancel the current question first.' },
};

export const Sending: Story = { args: { pending: true } };
