/**
 * Thinking music for while a Question is open: an original eight-bar loop, played by the
 * same synthesiser as the sound effects. A ticking clock, a walking bass and a marimba,
 * with a tune that joins in the second bar and fills out in the second half.
 */
import { note, type Layer } from './sound-effects.ts';

const BEAT = 60 / 108;
export const BAR_SECONDS = BEAT * 4;

/** Semitones from C: the bass note, then the chord the marimba runs up and down. */
const CHORDS = [
  { bass: -27, notes: [-15, -12, -8, -3] }, // A minor
  { bass: -31, notes: [-19, -15, -12, -7] }, // F
  { bass: -22, notes: [-22, -19, -15, -10] }, // D minor
  { bass: -32, notes: [-20, -16, -13, -8] }, // E
] as const;

const RUN = [0, 2, 1, 3, 2, 1, 3, 2] as const;

/** The tune, a bar at a time: [half-beat, semitones from C]. */
// prettier-ignore
const TUNE: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [[3, -3], [4, 0], [6, 5]],
  [[0, 2], [3, 5], [5, 9]],
  [[0, 8], [3, 4], [6, -1]],
  [[0, 9], [1, 7], [3, 4], [6, 0]],
  [[0, 5], [3, 9], [4, 7], [6, 5]],
  [[0, 2], [2, 5], [3, 9], [6, 14]],
  [[0, 11], [2, 8], [4, 4], [5, 8], [6, 11]],
];

export const BARS = TUNE.length;

const marimba = (at: number, semitones: number, volume: number): Layer[] => [
  { at, hz: note(semitones), seconds: 0.28, volume },
  { at, hz: note(semitones) * 3.9, seconds: 0.06, volume: volume * 0.35 },
];

/** Everything that plays in one bar; they go round after the last. */
export function musicBar(index: number): Layer[] {
  const bar = index % BARS;
  const chord = CHORDS[bar % CHORDS.length] ?? CHORDS[0];
  const half = BEAT / 2;
  const bass = (at: number, semitones: number): Layer => ({
    at,
    hz: note(semitones),
    seconds: 0.4,
    volume: 0.3,
    wave: 'triangle',
  });

  return [
    bass(0, chord.bass),
    bass(BEAT * 2, chord.bass + 7),
    bass(BEAT * 3.5, chord.bass + 12),
    ...RUN.flatMap((step, i) => marimba(i * half, chord.notes[step], i % 2 ? 0.07 : 0.11)),
    // Tick, tock.
    ...[0, 1, 2, 3].map((beat): Layer => ({
      at: beat * BEAT,
      hz: beat % 2 ? 1150 : 1500,
      seconds: 0.035,
      volume: 0.07,
      wave: 'triangle',
    })),
    ...(bar >= 4
      ? [1, 3, 5, 7].map((step): Layer => ({
          at: step * half,
          seconds: 0.05,
          noise: 8000,
          volume: 0.07,
        }))
      : []),
    ...(TUNE[bar] ?? []).flatMap(([step, semitones]) => marimba(step * half, semitones, 0.16)),
  ];
}
