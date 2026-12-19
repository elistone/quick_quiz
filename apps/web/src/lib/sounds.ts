/**
 * Plays the sound effects and the thinking music, unless this device has them off.
 * Browsers only allow sound after a tap, so nothing plays before the first one.
 */
import { ref, watch, type Ref } from 'vue';
import { createDesk, schedule, scheduleLayers, type Desk, type Sound } from './sound-effects.ts';
import { BAR_SECONDS, musicBar } from './thinking-music.ts';

/** An on/off choice shared by every screen and kept on this device. */
function savedChoice(key: string, fallback: boolean): Ref<boolean> {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(key);
  } catch {
    // Private mode: start from the fallback.
  }
  const choice = ref(saved === null ? fallback : saved === 'true');
  watch(
    choice,
    (value) => {
      try {
        localStorage.setItem(key, String(value));
      } catch {
        // Private mode: the choice lasts until the page closes.
      }
    },
    { flush: 'sync' },
  );
  return choice;
}

/** Silences everything. */
export const muted = savedChoice('quick-quiz.muted', false);
/** Thinking music, for a Host who reads Questions aloud and would rather not have it. */
export const musicOn = savedChoice('quick-quiz.music', true);

let context: AudioContext | undefined;
let desk: Desk | undefined;

/** Call once at start-up: gets sound ready on the first tap or key press, as browsers require. */
export function readySoundsOnFirstTouch(target: Document = document) {
  if (typeof AudioContext === 'undefined') return;
  const ready = () => {
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' });
      context.addEventListener('statechange', updateMusic);
      desk = createDesk(context);
    }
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

const MUSIC_VOLUME = 0.28;
/** Leaves room for the sound of the Question opening. */
const MUSIC_DELAY = 0.8;
/** Bars are lined up this far ahead, so a busy page never leaves a gap. */
const LOOK_AHEAD = 1.5;

let musicWanted = false;
let stopMusic: (() => void) | undefined;

function startMusic(audio: AudioContext, { input, hiss }: Desk): () => void {
  const volume = audio.createGain();
  volume.gain.value = MUSIC_VOLUME;
  volume.connect(input);
  let bar = 0;
  let next = audio.currentTime + MUSIC_DELAY;
  const lineUp = () => {
    while (next < audio.currentTime + LOOK_AHEAD) {
      // After a long sleep, carry on from now rather than rushing through what was missed.
      next = Math.max(next, audio.currentTime);
      scheduleLayers(audio, volume, hiss, musicBar(bar), next);
      bar += 1;
      next += BAR_SECONDS;
    }
  };
  lineUp();
  const timer = setInterval(lineUp, 250);
  return () => {
    clearInterval(timer);
    volume.gain.setTargetAtTime(0, audio.currentTime, 0.06);
    setTimeout(() => {
      volume.disconnect();
    }, 500);
  };
}

function updateMusic() {
  const canPlay = musicWanted && musicOn.value && !muted.value && context?.state === 'running';
  if (canPlay && !stopMusic && context && desk) {
    stopMusic = startMusic(context, desk);
  } else if (!canPlay && stopMusic) {
    stopMusic();
    stopMusic = undefined;
  }
}
watch([muted, musicOn], updateMusic, { flush: 'sync' });

/** Says whether thinking music should be playing. It fades out when it stops. */
export function setMusic(wanted: boolean) {
  musicWanted = wanted;
  updateMusic();
}
