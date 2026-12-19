import { onScopeDispose, readonly, ref, watch, type Ref } from 'vue';
import { reducedMotion } from '@/lib/reduced-motion.ts';

const COUNT_MS = 700;

/** A number that runs up (or down) to its new value, like a scoreboard. */
export function useCountUp(target: () => number): Readonly<Ref<number>> {
  const shown = ref(target());
  let frame = 0;
  watch(target, (to) => {
    cancelAnimationFrame(frame);
    const from = shown.value;
    if (reducedMotion()) {
      shown.value = to;
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      shown.value = Math.round(from + (to - from) * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  });
  onScopeDispose(() => {
    cancelAnimationFrame(frame);
  });
  return readonly(shown);
}
