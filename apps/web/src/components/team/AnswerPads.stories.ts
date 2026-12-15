import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import LettersPad from './LettersPad.vue';
import MultipleChoicePad from './MultipleChoicePad.vue';
import NumbersPad from './NumbersPad.vue';

const meta = {
  title: 'Team/AnswerPads',
  component: LettersPad,
  args: { onAnswer: fn() },
  render: (args) => ({
    components: { LettersPad },
    setup: () => ({ args }),
    template: '<div class="max-w-sm"><LettersPad v-bind="args" /></div>',
  }),
} satisfies Meta<typeof LettersPad>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Letters: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('button')).toHaveLength(24);
    await userEvent.click(canvas.getByRole('button', { name: 'Q/V' }));
    await expect(args.onAnswer).toHaveBeenCalledWith('Q');
  },
};

export const LettersAnswered: Story = {
  args: { chosen: 'V', disabled: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Q/V' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  },
};

const options = ['Stockholm', 'Oslo', 'Helsinki', 'A very long option that has to wrap onto lines'];

const multipleBase = {
  render: (args) => ({
    components: { MultipleChoicePad },
    setup: () => ({ args }),
    template: '<div class="max-w-sm"><MultipleChoicePad v-bind="args" /></div>',
  }),
} satisfies StoryObj<typeof MultipleChoicePad>;

export const MultipleChoice: StoryObj<typeof MultipleChoicePad> = {
  args: { options, onAnswer: fn() },
  ...multipleBase,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('button')).toHaveLength(4);
    await userEvent.click(canvas.getByRole('button', { name: /Oslo/ }));
    await expect(args.onAnswer).toHaveBeenCalledWith('B');
  },
};

export const MultipleChoiceAnswered: StoryObj<typeof MultipleChoicePad> = {
  ...multipleBase,
  args: { options, chosen: 'B', disabled: true },
};

const numbersBase = {
  render: (args) => ({
    components: { NumbersPad },
    setup: () => ({ args }),
    template: '<div class="max-w-sm"><NumbersPad v-bind="args" /></div>',
  }),
} satisfies StoryObj<typeof NumbersPad>;

export const Numbers: StoryObj<typeof NumbersPad> = {
  args: { onAnswer: fn() },
  ...numbersBase,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole('button', { name: 'Send' });
    // An empty answer can't be sent.
    await expect(send).toBeDisabled();

    for (const digit of ['1', '9', '6', '7']) {
      await userEvent.click(canvas.getByRole('button', { name: digit }));
    }
    await userEvent.click(canvas.getByRole('button', { name: 'Delete last digit' }));
    await userEvent.click(canvas.getByRole('button', { name: '6' }));
    await expect(canvas.getByRole('status')).toHaveAccessibleName('Your answer: 1966');
    await userEvent.click(send);
    await expect(args.onAnswer).toHaveBeenCalledWith('1966');
  },
};

export const NumbersStopAtTenDigits: StoryObj<typeof NumbersPad> = {
  ...numbersBase,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (let i = 0; i < 10; i++) await userEvent.click(canvas.getByRole('button', { name: '9' }));
    await expect(canvas.getByRole('button', { name: '9' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Send' })).toBeEnabled();
  },
};

export const NumbersAnswered: StoryObj<typeof NumbersPad> = {
  ...numbersBase,
  args: { chosen: '1966', disabled: true },
};
