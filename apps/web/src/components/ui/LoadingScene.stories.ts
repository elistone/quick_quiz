import type { Meta, StoryObj } from '@storybook/vue3-vite';
import LoadingScene from './LoadingScene.vue';

const meta = {
  title: 'UI/LoadingScene',
  component: LoadingScene,
  args: { message: 'Rejoining your game…' },
} satisfies Meta<typeof LoadingScene>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
