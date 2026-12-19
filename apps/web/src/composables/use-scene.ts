import { shallowRef, watch, type ShallowRef } from 'vue';
import { move, skipMove, type Move } from '@/lib/move.ts';

/**
 * Holds what's on screen, so going from one scene to the next can be animated: the old
 * scene stays up until the browser has its picture. Changes within a scene show at once.
 */
export function useScene<T>(options: {
  /** The latest state. */
  source: () => T;
  /** Which scene a state shows; undefined for nothing worth showing, which keeps the last one. */
  scene: (state: T) => string | undefined;
  /** How to get there; undefined to change at once. */
  moveFor: (from: string | undefined, to: string) => Move | undefined;
}): Readonly<ShallowRef<T>> {
  const { source, scene, moveFor } = options;
  const shown: ShallowRef<T> = shallowRef(source());
  /** A move has started but its change isn't on the page yet. */
  let pending = false;

  watch(source, (next) => {
    const from = scene(shown.value);
    const to = scene(next);
    if (to === undefined) return;
    if (to === from) {
      shown.value = next;
      return;
    }
    const kind = moveFor(from, to);
    if (!kind) {
      skipMove();
      shown.value = next;
      return;
    }
    // The server can send two changes back to back: one move shows the latest of them.
    if (pending) return;
    pending = true;
    move(kind, () => {
      pending = false;
      const latest = source();
      if (scene(latest) !== undefined) shown.value = latest;
    });
  });
  return shown;
}
