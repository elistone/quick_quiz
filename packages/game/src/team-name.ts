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

/** Most combining marks one character may carry (stops "zalgo" text). */
const MAX_MARKS_PER_CHARACTER = 3;
const CONTROL = /\p{Cc}/u;
const INVISIBLE_FORMAT = /\p{Cf}/u;
const EMOJI = /\p{Extended_Pictographic}/u;
/** Format characters that only make sense inside an emoji: joiner, variation selector, flag tags. */
function isEmojiFormat(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return code === 0x200d || code === 0xfe0f || (code >= 0xe0020 && code <= 0xe007f);
}

function onlyEmojiFormatCharacters(segment: string): boolean {
  for (const char of segment) {
    if (INVISIBLE_FORMAT.test(char) && !isEmojiFormat(char)) return false;
  }
  return true;
}
const MARK = /\p{M}/gu;

/**
 * Rejects characters people can't see or that rearrange text, so one Team
 * can't pass itself off as another ("Team\u200BA" vs "TeamA").
 */
function hasOnlyVisibleCharacters(name: string): boolean {
  for (const { segment } of segmenter.segment(name)) {
    if (CONTROL.test(segment)) return false;
    if (INVISIBLE_FORMAT.test(segment)) {
      if (!EMOJI.test(segment) || !onlyEmojiFormatCharacters(segment)) return false;
    }
    if ((segment.match(MARK)?.length ?? 0) > MAX_MARKS_PER_CHARACTER) return false;
  }
  return true;
}

/** Turns what a Team typed into the canonical form: NFKC, trimmed, single spaces. */
export function normalizeTeamName(input: string): string {
  return input.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

/** True only for an already-normalized, visible name of 1 to TEAM_NAME_MAX_LENGTH characters. */
export function isValidTeamName(name: string): boolean {
  if (name !== normalizeTeamName(name)) return false;
  if (!hasOnlyVisibleCharacters(name)) return false;
  const length = visibleLength(name);
  return length >= 1 && length <= TEAM_NAME_MAX_LENGTH;
}

/** Comparison key for "is this name already taken in this Game?". */
export function teamNameKey(name: string): string {
  return normalizeTeamName(name).toLocaleLowerCase();
}
