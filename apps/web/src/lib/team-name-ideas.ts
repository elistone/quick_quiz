/** Team names for "Surprise me". Every pairing fits the Team name rules (see the test). */
export const FIRST = [
  'Quiz',
  'Brainy',
  'Clever',
  'Cosmic',
  'Turbo',
  'Mighty',
  'Sneaky',
  'Electric',
];
export const SECOND = [
  'Badgers',
  'Otters',
  'Wizards',
  'Pickles',
  'Llamas',
  'Pigeons',
  'Waffles',
  'Rockets',
];

const pick = (words: readonly string[], random: () => number) =>
  words[Math.floor(random() * words.length)] ?? '';

/** A random Team name, never the one already showing. */
export function teamNameIdea(current: string, random: () => number = Math.random): string {
  const idea = `${pick(FIRST, random)} ${pick(SECOND, random)}`;
  if (idea !== current) return idea;
  const [first = '', second = ''] = idea.split(' ');
  return `${first} ${SECOND[(SECOND.indexOf(second) + 1) % SECOND.length] ?? ''}`;
}
