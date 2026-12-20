import { DEFAULT_QUESTION_SETTINGS } from '@quick-quiz/game';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, screen, userEvent, within } from 'storybook/test';
import { ref } from 'vue';
import { newDraft, settingsIn, type DraftSettings } from '@/lib/question-draft.ts';
import { quiz } from '../game/fixtures.ts';
import SettingsPanel from './SettingsPanel.vue';

const settings = settingsIn(newDraft(DEFAULT_QUESTION_SETTINGS));

const meta = {
  title: 'Host/SettingsPanel',
  component: SettingsPanel,
  args: { onLoad: fn(), onRemove: fn(), onEnd: fn() },
  render: (args) => ({
    components: { SettingsPanel },
    setup: () => ({ args, open: ref(true), settings: ref<DraftSettings | undefined>(settings) }),
    template: `
      <SettingsPanel v-bind="args" v-model:open="open" v-model:settings="settings" />
      <output class="sr-only" data-testid="settings">{{ settings }}</output>`,
  }),
} satisfies Meta<typeof SettingsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DuringAGame: Story = {
  play: async ({ canvasElement }) => {
    const panel = within(await screen.findByRole('dialog', { name: 'Settings' }));
    await userEvent.click(panel.getByRole('switch', { name: /Evil Mode/ }));
    await userEvent.click(panel.getByRole('button', { name: 'Increase Points' }));
    const now = within(canvasElement).getByTestId('settings');
    await expect(now).toHaveTextContent('"points": "4"');
    await expect(now).toHaveTextContent('"evilMode": true');

    const timer = panel.getByRole('textbox', { name: 'Timer (seconds)' });
    await userEvent.clear(timer);
    await userEvent.type(timer, '500');
    await expect(timer).toHaveAccessibleDescription(/Enter 5 to 120 seconds/);
  },
};

export const WithAQuiz: Story = { args: { quiz } };

/** Before a Game and after it, only this screen's own settings are left. */
export const NoGame: Story = {
  render: (args) => ({
    components: { SettingsPanel },
    setup: () => ({ args }),
    template: '<SettingsPanel v-bind="args" :open="true" />',
  }),
  play: async () => {
    const panel = within(await screen.findByRole('dialog', { name: 'Settings' }));
    await expect(panel.queryByRole('button', { name: 'End game' })).toBeNull();
    await expect(panel.getByRole('switch', { name: 'Hide answers' })).toBeVisible();
  },
};

export const EndsTheGame: Story = {
  play: async ({ args }) => {
    const panel = within(await screen.findByRole('dialog', { name: 'Settings' }));
    await userEvent.click(panel.getByRole('button', { name: 'End game' }));
    const confirm = within(await screen.findByRole('alertdialog'));
    await expect(args.onEnd).not.toHaveBeenCalled();
    await userEvent.click(confirm.getByRole('button', { name: 'End game' }));
    await expect(args.onEnd).toHaveBeenCalledOnce();
  },
};
