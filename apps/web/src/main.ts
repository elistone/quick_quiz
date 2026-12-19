import '@fontsource-variable/fredoka';
import '@fontsource-variable/inter';
import './styles/main.css';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { readySoundsOnFirstTouch } from './lib/sounds.ts';
import { router } from './router.ts';

readySoundsOnFirstTouch();

createApp(App).use(createPinia()).use(router).mount('#app');
