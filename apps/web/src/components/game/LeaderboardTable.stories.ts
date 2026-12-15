import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { teams } from './fixtures.ts';
import LeaderboardTable from './LeaderboardTable.vue';

const meta = {
  title: 'Game/LeaderboardTable',
  component: LeaderboardTable,
  args: { entries: teams },
} satisfies Meta<typeof LeaderboardTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TiesAndAway: Story = {};
export const SeenByATeam: Story = { args: { highlightTeamId: 'c' } };
export const SeenByAnAwayTeam: Story = { args: { highlightTeamId: 'b' } };
export const Final: Story = { args: { heading: 'Final leaderboard' } };
export const NoTeams: Story = { args: { entries: [] } };
