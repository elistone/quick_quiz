import '@fontsource-variable/fredoka';
import '@fontsource-variable/inter';
import '../src/styles/main.css';
import type { Preview } from '@storybook/vue3-vite';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Colour theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: import.meta.env['VITE_STORYBOOK_THEME'] === 'dark' ? 'dark' : 'light' },
  decorators: [
    (story, context) => {
      document.documentElement.dataset['theme'] = String(context.globals['theme'] ?? 'light');
      return {
        components: { story },
        template: '<div class="bg-bg p-6 text-fg"><story /></div>',
      };
    },
  ],
  parameters: {
    layout: 'fullscreen',
    // Accessibility violations fail the story's test (WCAG 2.2 AA target).
    a11y: { test: 'error' },
    controls: { matchers: { color: /(background|color)$/i } },
  },
};

export default preview;
