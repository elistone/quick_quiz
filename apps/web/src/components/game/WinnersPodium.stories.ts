import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { teams } from './fixtures.ts';
import WinnersPodium from './WinnersPodium.vue';

const meta = {
  title: 'Game/WinnersPodium',
  component: WinnersPodium,
  args: { entries: teams },
} satisfies Meta<typeof WinnersPodium>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TiedForSecond: Story = {};
export const OneTeam: Story = { args: { entries: teams.slice(0, 1) } };
export const NoTeams: Story = { args: { entries: [] } };
