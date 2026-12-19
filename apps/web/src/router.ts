import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router';
import { move, type Move } from './lib/move.ts';
import HomeView from './views/HomeView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '', depth: 0, stage: true } },
    {
      path: '/host',
      name: 'host',
      component: () => import('./views/HostView.vue'),
      meta: { title: 'Host a game', depth: 1 },
    },
    {
      path: '/join/:gameCode?',
      name: 'join',
      component: () => import('./views/JoinView.vue'),
      meta: { title: 'Join a game', depth: 1, stage: true },
    },
    {
      path: '/play',
      name: 'play',
      component: () => import('./views/PlayView.vue'),
      meta: { title: 'Playing', depth: 2, stage: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('./views/NotFoundView.vue'),
      meta: { title: 'Page not found', depth: 1 },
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

function moveBetween(from: RouteLocationNormalized, to: RouteLocationNormalized): Move {
  if (from.name === 'join' && to.name === 'play') return 'enter';
  return Number(to.meta['depth']) < Number(from.meta['depth']) ? 'back' : 'forward';
}

// The last guard, once the next screen's code is loaded: take the picture, then go.
router.beforeResolve((to, from) => {
  if (from.matched.length === 0 || from.name === to.name) return;
  return new Promise<void>((go) => {
    move(moveBetween(from, to), () => {
      const arrived = new Promise<void>((resolve) => {
        const stop = router.afterEach(() => {
          stop();
          resolve();
        });
      });
      go();
      return arrived;
    });
  });
});
