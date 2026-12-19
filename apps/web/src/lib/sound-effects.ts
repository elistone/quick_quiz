/**
 * The sound effects, as recipes for the browser's own synthesiser: no media files to ship
 * or license (ADR-0003). Playing and muting them is in sounds.ts.
 */

interface Tone {
  /** Seconds from the start of the effect. */
  at: number;
  hz: number;
  /** Slides to this pitch. */
  to?: number;
  seconds: number;
  wave?: OscillatorType;
  volume: number;
  /** Seconds to reach full volume. Short is a hit, long is a swell. */
  attack?: number;
}

/** Hiss through a moving filter: whooshes, drums and cymbals. */
interface Noise {
  at: number;
  seconds: number;
  noise: number;
  /** The filter slides to this pitch. */
  to?: number;
  /** How narrow the filter is: higher is closer to a note. */
  focus?: number;
  volume: number;
  attack?: number;
}

export type Layer = Tone | Noise;

const C5 = 523.25;
/** A note, in semitones above the C in the middle of a phone speaker's range. */
export const note = (semitones: number) => C5 * 2 ** (semitones / 12);

/** A struck bell: the note, plus two fainter ones above that die away sooner. */
const bell = (at: number, semitones: number, seconds: number, volume = 0.2): Layer[] => [
  { at, hz: note(semitones), seconds, volume, wave: 'triangle' },
  { at, hz: note(semitones) * 2, seconds: seconds * 0.6, volume: volume * 0.4 },
  { at, hz: note(semitones) * 3.01, seconds: seconds * 0.3, volume: volume * 0.2 },
];

/** A brassy stab: two saws, slightly apart. */
const brass = (at: number, semitones: number, seconds: number, volume = 0.07): Layer[] =>
  [0.997, 1.003].map((detune) => ({
    at,
    hz: note(semitones) * detune,
    seconds,
    volume,
    wave: 'sawtooth',
    attack: 0.02,
  }));

const drum = (at: number, volume = 0.5): Layer[] => [
  { at, hz: 190, to: 60, seconds: 0.22, volume },
  { at, seconds: 0.08, noise: 1800, to: 500, volume: volume * 0.5 },
];

const cymbal = (at: number, seconds: number, volume = 0.12): Layer => ({
  at,
  seconds,
  noise: 7000,
  to: 4500,
  focus: 0.6,
  volume,
});

const whoosh = (at: number, seconds: number, from: number, to: number, volume = 0.3): Layer => ({
  at,
  seconds,
  noise: from,
  to,
  focus: 1.2,
  volume,
  attack: seconds * 0.45,
});

const MAJOR = [0, 4, 7, 12];
const inTurn = <T>(items: readonly T[], each: (item: T, index: number) => Layer[]): Layer[] =>
  items.flatMap(each);

const correct: Layer[] = [
  ...inTurn(MAJOR, (semitones, i) => bell(i * 0.08, semitones, 0.35)),
  ...inTurn([4, 7, 12], (semitones) => bell(0.34, semitones, 0.8, 0.1)),
];

export const EFFECTS = {
  tap: [
    { at: 0, hz: 700, to: 420, seconds: 0.05, volume: 0.25 },
    { at: 0, seconds: 0.015, noise: 3000, volume: 0.15 },
  ],
  /** This Team's answer is in: a heavy bolt, then a ping. */
  lock: [...drum(0, 0.4), ...bell(0.09, 7, 0.3), ...bell(0.09, 12, 0.4, 0.12)],
  correct,
  /** Correct and first: the same, with a run of sparkles on top. */
  fastest: [
    ...correct,
    ...inTurn([12, 16, 19, 24, 28, 31], (semitones, i) =>
      bell(0.45 + i * 0.06, semitones, 0.3, 0.1),
    ),
    cymbal(0.45, 0.9, 0.06),
  ],
  wrong: [
    ...brass(0, -5, 0.22, 0.1),
    ...brass(0.2, -6, 0.22, 0.1),
    { at: 0.42, hz: note(-8), to: note(-13), seconds: 0.6, volume: 0.16, wave: 'sawtooth' },
  ],
  /** The reveal, for a Team that didn't answer. */
  missed: [...bell(0, 3, 0.25, 0.14), ...bell(0.16, -2, 0.45, 0.14)],
  join: [
    { at: 0, hz: note(-5), to: note(7), seconds: 0.09, volume: 0.25 },
    ...bell(0.07, 7, 0.35, 0.16),
  ],
  /** A Question opens. */
  open: [
    whoosh(0, 0.35, 400, 3500),
    ...drum(0.28, 0.45),
    ...inTurn([-12, 0, 7, 12], (semitones) => brass(0.28, semitones, 0.5, 0.05)),
    cymbal(0.28, 0.6, 0.08),
  ],
  /** One of the last seconds; played higher each time. */
  tick: [
    { at: 0, hz: 950, to: 800, seconds: 0.07, volume: 0.3, wave: 'triangle' },
    { at: 0, seconds: 0.02, noise: 2500, volume: 0.2 },
  ],
  closed: [
    ...drum(0, 0.5),
    ...inTurn([-12, -11, 0], (semitones) => brass(0, semitones, 0.7, 0.08)),
  ],
  /** The Host reveals the answer to the room. */
  reveal: [
    ...drum(0, 0.4),
    cymbal(0, 1, 0.12),
    ...inTurn(MAJOR, (semitones) => bell(0.02, semitones, 1, 0.12)),
  ],
  whoosh: [whoosh(0, 0.4, 500, 2600)],
  /** Teams sliding past each other on the Leaderboard. */
  shuffle: [
    whoosh(0, 0.8, 700, 3200, 0.2),
    ...inTurn([0, 2, 4, 7, 9, 12], (semitones, i) => bell(i * 0.12, semitones, 0.25, 0.14)),
  ],
  /** Timed to WinnersPodium: third, second and first arrive, then the crown lands. */
  podium: [
    ...inTurn([0.25, 0.65, 1.05], (at, i) => [
      ...drum(at, 0.4),
      ...inTurn([0, 7], (fifth) => brass(at, fifth + i * 2 - 5, 0.3, 0.06)),
    ]),
    { at: 1.05, seconds: 0.95, noise: 2200, to: 5000, focus: 0.8, volume: 0.1, attack: 0.9 },
    ...drum(1.95, 0.5),
    cymbal(1.95, 1.6, 0.14),
    ...inTurn([-12, 0, 4, 7, 12], (semitones) => brass(1.95, semitones, 1.3, 0.045)),
    ...inTurn([12, 16, 19, 24], (semitones, i) => bell(2.05 + i * 0.09, semitones, 0.7, 0.12)),
  ],
} as const satisfies Record<string, readonly Layer[]>;

export type Sound = keyof typeof EFFECTS;

/** Evens out how loud the effects are, measured through the desk. */
const LEVELS: Record<Sound, number> = {
  tap: 0.9,
  lock: 0.8,
  correct: 1.45,
  fastest: 1.55,
  wrong: 1.9,
  missed: 1.35,
  join: 1.4,
  open: 1.05,
  tick: 1.85,
  closed: 0.9,
  reveal: 0.8,
  whoosh: 2.25,
  shuffle: 2.15,
  podium: 1.15,
};

/** Seconds from the start to the last layer's end, without the room's echo. */
export const lengthOf = (sound: Sound): number =>
  Math.max(...EFFECTS[sound].map((layer) => layer.at + layer.seconds));

const SILENCE = 0.0001;

function noiseBuffer(context: BaseAudioContext, seconds: number, shape: (t: number) => number) {
  const length = Math.ceil(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * shape(i / length);
  return buffer;
}

export interface Desk {
  input: AudioNode;
  hiss: AudioBuffer;
}

/** Leaves sound alone up to 0.6, then bends it so it never passes 0.95, where speakers crackle. */
const CEILING = Float32Array.from({ length: 2049 }, (_, i) => {
  const x = i / 1024 - 1;
  const over = Math.max(0, Math.abs(x) - 0.6);
  return Math.sign(x) * (Math.min(Math.abs(x), 0.6) + 0.35 * Math.tanh(over / 0.35));
});

/** The mixing desk every effect goes through: a little room echo, and a limit on loudness. */
export function createDesk(context: BaseAudioContext): Desk {
  const input = context.createGain();
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.002;
  const room = context.createConvolver();
  room.buffer = noiseBuffer(context, 0.9, (t) => (1 - t) ** 3);
  const echo = context.createGain();
  echo.gain.value = 0.18;
  input.connect(limiter);
  input.connect(room).connect(echo).connect(limiter);
  // The limiter lets the first instant of a hit through, so round off whatever is left.
  const ceiling = context.createWaveShaper();
  ceiling.curve = CEILING;
  limiter.connect(ceiling).connect(context.destination);
  return { input, hiss: noiseBuffer(context, 2, () => 1) };
}

/** Plays an effect at a moment on the context's clock, moved up or down by some semitones. */
export function schedule(
  context: BaseAudioContext,
  desk: Desk,
  sound: Sound,
  when: number,
  semitones = 0,
) {
  const level = context.createGain();
  level.gain.value = LEVELS[sound];
  level.connect(desk.input);
  scheduleLayers(context, level, desk.hiss, EFFECTS[sound], when, semitones);
}

/** Lines up layers on the context's clock, into any part of the desk. */
export function scheduleLayers(
  context: BaseAudioContext,
  output: AudioNode,
  hiss: AudioBuffer,
  layers: readonly Layer[],
  when: number,
  semitones = 0,
) {
  const shift = 2 ** (semitones / 12);
  for (const layer of layers) {
    const start = when + layer.at;
    const end = start + layer.seconds;
    const gain = context.createGain();
    gain.gain.setValueAtTime(SILENCE, start);
    gain.gain.exponentialRampToValueAtTime(layer.volume, start + (layer.attack ?? 0.004));
    gain.gain.exponentialRampToValueAtTime(SILENCE, end);
    gain.connect(output);

    if ('noise' in layer) {
      const source = context.createBufferSource();
      source.buffer = hiss;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = layer.focus ?? 0.9;
      filter.frequency.setValueAtTime(layer.noise, start);
      if (layer.to) filter.frequency.exponentialRampToValueAtTime(layer.to, end);
      source.connect(filter).connect(gain);
      source.start(start);
      source.stop(end);
    } else {
      const source = context.createOscillator();
      source.type = layer.wave ?? 'sine';
      source.frequency.setValueAtTime(layer.hz * shift, start);
      if (layer.to) source.frequency.exponentialRampToValueAtTime(layer.to * shift, end);
      source.connect(gain);
      source.start(start);
      source.stop(end);
    }
  }
}
