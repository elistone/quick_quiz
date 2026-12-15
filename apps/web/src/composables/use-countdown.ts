import { onScopeDispose, readonly, ref, watchEffect, type Ref } from 'vue';
import { msUntil } from '@/lib/server-clock.ts';

/** Milliseconds left until `closesAt` on the server's clock, updated a few times a second. */
export function useCountdown(
  closesAt: () => number | undefined,
  offset: () => number,
  tickMs = 200,
): Readonly<Ref<number>> {
  const msLeft = ref(0);
  const update = () => {
    const at = closesAt();
    msLeft.value = at === undefined ? 0 : msUntil(at, offset());
  };
  watchEffect(update);
  const timer = setInterval(update, tickMs);
  onScopeDispose(() => {
    clearInterval(timer);
  });
  return readonly(msLeft);
}
