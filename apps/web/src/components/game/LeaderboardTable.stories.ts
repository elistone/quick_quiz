import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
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
/** Opens on the old order, then everyone moves. */
export const Shuffles: Story = {
  args: {
    highlightTeamId: teams[0]?.id,
    scoresBefore: Object.fromEntries(teams.map(({ id }, index) => [id, index])),
    onShuffle: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const firstRow = () => within(canvasElement).getAllByRole('row')[1];
    await expect(firstRow()).toHaveTextContent(teams.at(-1)?.name ?? '');
    await waitFor(() => expect(args.onShuffle).toHaveBeenCalledOnce(), { timeout: 3000 });
    await waitFor(() => expect(firstRow()).toHaveTextContent(teams[0]?.name ?? ''));
    await expect(firstRow()).toHaveTextContent('up');
  },
};
export const NoTeams: Story = { args: { entries: [] } };
