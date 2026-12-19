import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, screen, userEvent, within } from 'storybook/test';
import PlayMenu from './PlayMenu.vue';

const meta = {
  title: 'Team/PlayMenu',
  component: PlayMenu,
  args: { onLeave: fn() },
  render: (args) => ({
    components: { PlayMenu },
    setup: () => ({ args }),
    template: '<div class="inline-block bg-stage"><PlayMenu v-bind="args" /></div>',
  }),
} satisfies Meta<typeof PlayMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Menu' }));
    const sound = within(await screen.findByRole('dialog')).getByRole('switch', { name: 'Sound' });
    const before = sound.getAttribute('aria-checked');
    await userEvent.click(sound);
    await expect(sound).not.toHaveAttribute('aria-checked', before ?? '');
    await userEvent.click(sound);
    await expect(sound).toHaveAttribute('aria-checked', before ?? '');
  },
};

export const Leaves: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Menu' }));
    const menu = within(await screen.findByRole('dialog'));
    await userEvent.click(menu.getByRole('button', { name: 'Leave game' }));
    await expect(args.onLeave).toHaveBeenCalledOnce();
  },
};
