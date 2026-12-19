import { onMounted, onUnmounted } from 'vue';

/**
 * Keeps the screen on while a Game is showing, so a phone doesn't sleep between
 * Questions. Browsers only allow it over HTTPS; elsewhere this does nothing.
 */
export function useWakeLock() {
  let lock: WakeLockSentinel | undefined;
  let active = false;
  const isActive = () => active;

  async function acquire() {
    // The browser drops the lock whenever the page is hidden, so ask again each time it's back.
    if (!active || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try {
      const acquired = await navigator.wakeLock.request('screen');
      // The screen may have been left while the browser was deciding.
      if (isActive()) lock = acquired;
      else void acquired.release();
    } catch {
      // Refused, for example on low battery. The Game works the same.
    }
  }
  const onVisible = () => void acquire();

  onMounted(() => {
    active = true;
    document.addEventListener('visibilitychange', onVisible);
    void acquire();
  });
  onUnmounted(() => {
    active = false;
    document.removeEventListener('visibilitychange', onVisible);
    void lock?.release();
  });
}
