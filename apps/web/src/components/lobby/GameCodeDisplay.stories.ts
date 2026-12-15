import type { Meta, StoryObj } from '@storybook/vue3-vite';
import GameCodeDisplay from './GameCodeDisplay.vue';

const meta = {
  title: 'Lobby/GameCodeDisplay',
  component: GameCodeDisplay,
  args: { gameCode: 'BCDF', joinUrl: 'http://quiz.local:3000/join/BCDF' },
} satisfies Meta<typeof GameCodeDisplay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WidestLetters: Story = {
  args: { gameCode: 'WMWM', joinUrl: 'https://quick-quiz.example.org/join/WMWM' },
};
export const Compact: Story = { args: { compact: true } };
