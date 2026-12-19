import type { Meta, StoryObj } from '@storybook/vue3-vite';
import WaitingScene from './WaitingScene.vue';

const meta = {
  title: 'Lobby/WaitingScene',
  component: WaitingScene,
  args: { name: 'Quiz Rascals', message: 'Waiting for the next question…' },
} satisfies Meta<typeof WaitingScene>;

export default meta;
type Story = StoryObj<typeof meta>;

export const JustJoined: Story = {
  args: { heading: 'You’re in!', message: 'Waiting for the Host to start…' },
};
export const BetweenQuestions: Story = {};
export const AfterACancel: Story = {
  args: { note: 'The Host cancelled that question. Nobody scored.' },
};
