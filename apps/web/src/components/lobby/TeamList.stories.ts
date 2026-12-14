import type { Meta, StoryObj } from '@storybook/vue3-vite';
import TeamList from './TeamList.vue';

const teams = [
  { id: 'a', name: 'Quiz Rascals', connected: true },
  { id: 'b', name: 'The Know-It-Owls', connected: true },
  { id: 'c', name: 'Les Quizerables', connected: false },
  { id: 'd', name: '👨‍👩‍👧‍👦 Family Fortunes', connected: true },
  { id: 'e', name: 'Wwwwwwwwwwwwwwwwwwww', connected: true },
];

const meta = {
  title: 'Lobby/TeamList',
  component: TeamList,
  args: { teams },
} satisfies Meta<typeof TeamList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { teams: [] } };
export const WithTeams: Story = {};
export const SeenByATeam: Story = { args: { highlightTeamId: 'b' } };
