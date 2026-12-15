import type { StorybookConfig } from '@storybook/vue3-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  // Component docs come from Storybook's docgen server (on by default since Storybook 11).
  framework: '@storybook/vue3-vite',
  core: { disableTelemetry: true },
};

export default config;
