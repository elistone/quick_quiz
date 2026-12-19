import type { Meta, StoryObj } from '@storybook/vue3-vite';
import LoadingTiles from './LoadingTiles.vue';

const meta = { title: 'UI/LoadingTiles', component: LoadingTiles } satisfies Meta<
  typeof LoadingTiles
>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {};
export const Small: Story = { args: { small: true } };
