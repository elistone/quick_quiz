/** Short buzzes on phones that support them (Android). iPhones ignore them. */
const patterns = { tap: 15, correct: [40, 60, 40], wrong: 160 } as const;

export function buzz(kind: keyof typeof patterns) {
  if (!('vibrate' in navigator)) return;
  const pattern = patterns[kind];
  navigator.vibrate(typeof pattern === 'number' ? pattern : [...pattern]);
}
