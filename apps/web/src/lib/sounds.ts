/**
 * Short sound effects, made in code: no media files to ship or license (ADR-0003).
 * Browsers only allow sound after a tap, so nothing plays before the first one.
 */
import { ref, watch } from 'vue';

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

interface Note {
  /** Seconds from the start of the sound. */
  at: number;
  hz: number;
  /** Slides to this pitch. */
  to?: number;
  seconds: number;
  wave?: OscillatorType;
  volume?: number;
}

const tune = (pitches: number[], step: number, seconds: number, volume = 0.12): Note[] =>
  pitches.map((hz, i) => ({ at: i * step, hz, seconds, wave: 'triangle', volume }));

const SOUNDS = {
  tap: [{ at: 0, hz: 420, to: 620, seconds: 0.06 }],
  lock: [
    { at: 0, hz: 180, to: 90, seconds: 0.12, volume: 0.25 },
    { at: 0.05, hz: 880, seconds: 0.14, wave: 'triangle' },
  ],
  correct: tune([523, 659, 784, 1047], 0.09, 0.24),
  wrong: [
    { at: 0, hz: 220, to: 175, seconds: 0.2, wave: 'sawtooth', volume: 0.07 },
    { at: 0.2, hz: 165, to: 110, seconds: 0.38, wave: 'sawtooth', volume: 0.07 },
  ],
  join: tune([587, 880], 0.08, 0.16),
  open: tune([392, 523, 784], 0.1, 0.2),
  tick: [{ at: 0, hz: 1100, seconds: 0.04, wave: 'square', volume: 0.05 }],
  closed: [{ at: 0, hz: 330, to: 130, seconds: 0.45, wave: 'sawtooth', volume: 0.08 }],
  fanfare: tune([523, 523, 523, 698, 880, 1047], 0.13, 0.32),
} as const satisfies Record<string, readonly Note[]>;

export type Sound = keyof typeof SOUNDS;

let context: AudioContext | undefined;

/** Call once at start-up: gets sound ready on the first tap or key press, as browsers require. */
export function readySoundsOnFirstTouch(target: Document = document) {
  if (typeof AudioContext === 'undefined') return;
  const ready = () => {
    context ??= new AudioContext();
    // Phones suspend audio in the background, so wake it on later taps too.
    if (context.state !== 'running') void context.resume();
  };
  target.addEventListener('pointerup', ready, { passive: true });
  target.addEventListener('keydown', ready, { passive: true });
}

export function play(sound: Sound) {
  if (muted.value || context?.state !== 'running') return;
  const notes: readonly Note[] = SOUNDS[sound];
  for (const { at, hz, to, seconds, wave = 'sine', volume = 0.15 } of notes) {
    const start = context.currentTime + at;
    const end = start + seconds;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(hz, start);
    if (to) oscillator.frequency.exponentialRampToValueAtTime(to, end);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end);
  }
}
