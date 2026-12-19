import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, screen, userEvent, within } from 'storybook/test';
import InstallButton from './InstallButton.vue';

const meta = {
  title: 'UI/InstallButton',
  component: InstallButton,
  args: { browser: 'apple' },
  render: (args) => ({
    components: { InstallButton },
    setup: () => ({ args }),
    template: '<div class="inline-block bg-stage"><InstallButton v-bind="args" /></div>',
  }),
} satisfies Meta<typeof InstallButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnAnIPhone: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Get the app' }));
    await expect(await screen.findByRole('dialog')).toHaveTextContent('Add to Home Screen');
  },
};
