import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { teams } from '../game/fixtures.ts';
import TeamBadge from './TeamBadge.vue';

const meta = {
  title: 'UI/TeamBadge',
  component: TeamBadge,
  args: { name: 'Quiz Rascals' },
} satisfies Meta<typeof TeamBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Large: Story = { args: { size: 'lg' } };
export const ManyTeams: Story = {
  render: () => ({
    components: { TeamBadge },
    setup: () => ({ teams }),
    template:
      '<ul class="flex flex-col gap-2"><li v-for="t in teams" :key="t.id" class="flex items-center gap-3"><TeamBadge :name="t.name" />{{ t.name }}</li></ul>',
  }),
};
