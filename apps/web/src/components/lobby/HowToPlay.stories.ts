import type { Meta, StoryObj } from '@storybook/vue3-vite';
import HowToPlay from './HowToPlay.vue';

const meta = { title: 'Lobby/HowToPlay', component: HowToPlay } satisfies Meta<typeof HowToPlay>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
