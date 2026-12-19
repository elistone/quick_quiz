import type { InjectionKey, Ref } from 'vue';

/** The six hues shared by Multiple Choice options and Team badges. Decorative: text always says it too. */
const HUES = ['bg-hue-1', 'bg-hue-2', 'bg-hue-3', 'bg-hue-4', 'bg-hue-5', 'bg-hue-6'] as const;

/** An option keeps its colour everywhere: the Host Screen and every phone match. */
export function optionHue(index: number): string {
  return HUES[index % HUES.length] ?? HUES[0];
}

/** Team names in the order they joined. Screens provide it, so the first six Teams never share a colour. */
export const teamOrderKey: InjectionKey<Ref<readonly string[]>> = Symbol('team order');

/** A Team's colour: by joining order, the same on every screen; from its name if the order isn't known. */
export function teamHue(name: string, order: readonly string[] = []): string {
  const position = order.indexOf(name);
  if (position >= 0) return optionHue(position);
  let hash = 0;
  for (const char of name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return optionHue(hash);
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
