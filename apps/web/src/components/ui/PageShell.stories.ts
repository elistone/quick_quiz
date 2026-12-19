import type { Meta, StoryObj } from '@storybook/vue3-vite';
import PageShell from './PageShell.vue';

const meta = {
  title: 'UI/PageShell',
  component: PageShell,
  decorators: [() => ({ template: '<div class="-m-6"><story /></div>' })],
  render: (args) => ({
    components: { PageShell },
    setup: () => ({ args }),
    template: '<PageShell v-bind="args"><p>Content scrolls; the bar stays.</p></PageShell>',
  }),
} satisfies Meta<typeof PageShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TeamScreen: Story = {
  args: { title: 'Game over', stage: true },
  globals: { theme: 'dark' },
};
export const StartScreen: Story = {
  args: { bare: true, stage: true },
  globals: { theme: 'dark' },
};
export const HostScreen: Story = { args: { title: 'Lobby', width: 'wide' } };
