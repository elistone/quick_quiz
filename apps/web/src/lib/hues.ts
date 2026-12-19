/** The six hues shared by Multiple Choice options and Team badges. Decorative: text always says it too. */
const HUES = ['bg-hue-1', 'bg-hue-2', 'bg-hue-3', 'bg-hue-4', 'bg-hue-5', 'bg-hue-6'] as const;

/** An option keeps its colour everywhere: the Host Screen and every phone match. */
export function optionHue(index: number): string {
  return HUES[index % HUES.length] ?? HUES[0];
}

/** The same Team name always gets the same colour, on every screen. */
export function teamHue(name: string): string {
  // FNV-1a, then a final mix so similar names still land on different hues.
  let hash = 0x811c9dc5;
  for (const char of name) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = (hash ^ (hash >>> 12)) >>> 0;
  return HUES[hash % HUES.length] ?? HUES[0];
}

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const firstCharacter = (word: string) => segmenter.segment(word)[Symbol.iterator]().next().value;

/** First letters of the first and last words; a name starting with an emoji shows the emoji. */
export function teamInitials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const first = firstCharacter(words[0] ?? '')?.segment ?? '?';
  if (/\p{Extended_Pictographic}/u.test(first)) return first;
  const last = words.length > 1 ? (firstCharacter(words.at(-1) ?? '')?.segment ?? '') : '';
  return (first + last).toLocaleUpperCase();
}
