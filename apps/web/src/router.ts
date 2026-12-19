import { createRouter, createWebHistory } from 'vue-router';
import HomeView from './views/HomeView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '', stage: true } },
    {
      path: '/host',
      name: 'host',
      component: () => import('./views/HostView.vue'),
      meta: { title: 'Host a game' },
    },
    {
      path: '/join/:gameCode?',
      name: 'join',
      component: () => import('./views/JoinView.vue'),
      meta: { title: 'Join a game', stage: true },
    },
    {
      path: '/play',
      name: 'play',
      component: () => import('./views/PlayView.vue'),
      meta: { title: 'Playing', stage: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('./views/NotFoundView.vue'),
      meta: { title: 'Page not found' },
    },
  ],
});

router.afterEach((to) => {
  // Team screens are always the dark stage; the Host Screen follows the device.
  if (to.meta['stage']) document.documentElement.dataset['theme'] = 'dark';
  else delete document.documentElement.dataset['theme'];
  const title = typeof to.meta['title'] === 'string' ? to.meta['title'] : '';
  document.title = title ? `${title} · Quick Quiz` : 'Quick Quiz';
});
