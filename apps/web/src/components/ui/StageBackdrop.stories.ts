import type { Meta, StoryObj } from '@storybook/vue3-vite';
import StageBackdrop from './StageBackdrop.vue';

const meta = {
  title: 'UI/StageBackdrop',
  component: StageBackdrop,
  render: () => ({
    components: { StageBackdrop },
    template: '<div class="relative h-160 max-w-md bg-stage"><StageBackdrop /></div>',
  }),
} satisfies Meta<typeof StageBackdrop>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
