/**
 * Plays the sound effects (sound-effects.ts), unless this device is muted.
 * Browsers only allow sound after a tap, so nothing plays before the first one.
 */
import { ref, watch } from 'vue';
import { createDesk, schedule, type Desk, type Sound } from './sound-effects.ts';

const KEY = 'quick-quiz.muted';

function loadMuted(): boolean {
  try {
    return localStorage.getItem(KEY) === 'true';
  } catch {
    return false;
  }
}

/** Shared by every screen and kept on this device. */
export const muted = ref(loadMuted());
watch(
  muted,
  (value) => {
    try {
      localStorage.setItem(KEY, String(value));
    } catch {
      // Private mode: the choice lasts until the page closes.
    }
  },
  { flush: 'sync' },
);

let context: AudioContext | undefined;
let desk: Desk | undefined;

/** Call once at start-up: gets sound ready on the first tap or key press, as browsers require. */
export function readySoundsOnFirstTouch(target: Document = document) {
  if (typeof AudioContext === 'undefined') return;
  const ready = () => {
    context ??= new AudioContext({ latencyHint: 'interactive' });
    desk ??= createDesk(context);
    // Phones suspend audio in the background, so wake it on later taps too.
    if (context.state !== 'running') void context.resume();
  };
  target.addEventListener('pointerup', ready, { passive: true });
  target.addEventListener('keydown', ready, { passive: true });
}

/** Plays an effect, moved up or down by some semitones. */
export function play(sound: Sound, semitones = 0) {
  if (muted.value || !desk || context?.state !== 'running') return;
  schedule(context, desk, sound, context.currentTime, semitones);
}
