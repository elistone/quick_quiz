import { createRouter, createWebHistory } from 'vue-router';
import HomeView from './views/HomeView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '' } },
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
      meta: { title: 'Join a game' },
    },
    {
      path: '/play',
      name: 'play',
      component: () => import('./views/PlayView.vue'),
      meta: { title: 'Playing' },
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
  const title = typeof to.meta['title'] === 'string' ? to.meta['title'] : '';
  document.title = title ? `${title} · Quick Quiz` : 'Quick Quiz';
});
