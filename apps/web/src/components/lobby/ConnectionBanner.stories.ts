import type { Meta, StoryObj } from '@storybook/vue3-vite';
import ConnectionBanner from './ConnectionBanner.vue';

const meta = {
  title: 'Lobby/ConnectionBanner',
  component: ConnectionBanner,
  args: { connection: 'reconnecting' },
} satisfies Meta<typeof ConnectionBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Reconnecting: Story = {};
export const Connected: Story = { args: { connection: 'connected' } };
