/**
 * Team names: what a Team is called in the lobby and on the scoreboard.
 * 1–20 visible characters, unique within a Game ignoring case and spacing.
 */
export const TEAM_NAME_MAX_LENGTH = 20;

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** Counts user-perceived characters, so an emoji or accented letter counts once. */
function visibleLength(text: string): number {
  return Array.from(segmenter.segment(text)).length;
}

/** Turns what a Team typed into the canonical form: trimmed, single spaces. */
export function normalizeTeamName(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/** True only for an already-normalized name of 1 to TEAM_NAME_MAX_LENGTH characters. */
export function isValidTeamName(name: string): boolean {
  if (name !== normalizeTeamName(name)) return false;
  const length = visibleLength(name);
  return length >= 1 && length <= TEAM_NAME_MAX_LENGTH;
}

/** Comparison key for "is this name already taken in this Game?". */
export function teamNameKey(name: string): string {
  return normalizeTeamName(name).toLocaleLowerCase();
}
