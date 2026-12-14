import { describe, expect, it } from 'vitest';
import {
  TEAM_NAME_MAX_LENGTH,
  isValidTeamName,
  normalizeTeamName,
  teamNameKey,
} from './team-name.ts';

describe('normalizeTeamName', () => {
  it('trims and collapses runs of whitespace', () => {
    expect(normalizeTeamName('  The   Quizzy \t Rascals ')).toBe('The Quizzy Rascals');
  });
});

describe('isValidTeamName', () => {
  it('accepts 1 to TEAM_NAME_MAX_LENGTH characters', () => {
    expect(isValidTeamName('A')).toBe(true);
    expect(isValidTeamName('x'.repeat(TEAM_NAME_MAX_LENGTH))).toBe(true);
  });

  it('rejects empty and over-long names', () => {
    expect(isValidTeamName('')).toBe(false);
    expect(isValidTeamName('x'.repeat(TEAM_NAME_MAX_LENGTH + 1))).toBe(false);
  });

  it('counts what people see, so an emoji is one character', () => {
    const familyEmoji = '👨‍👩‍👧‍👦';
    expect(isValidTeamName(familyEmoji.repeat(TEAM_NAME_MAX_LENGTH))).toBe(true);
    expect(isValidTeamName(familyEmoji.repeat(TEAM_NAME_MAX_LENGTH + 1))).toBe(false);
  });

  it('rejects names that are not already normalized', () => {
    expect(isValidTeamName(' padded ')).toBe(false);
    expect(isValidTeamName('two  spaces')).toBe(false);
  });
});

describe('isValidTeamName against spoofing', () => {
  it.each([
    ['zero-width space', 'Team\u200BA'],
    ['zero-width space alone', '\u200B'],
    ['right-to-left override', 'Team \u202Eslacsar'],
    ['control character', 'Team\u0007A'],
    ['zalgo stack', 'Z' + '\u0301'.repeat(10)],
  ])('rejects a name with a %s', (_label, name) => {
    expect(isValidTeamName(normalizeTeamName(name))).toBe(false);
  });

  it('still accepts emoji built with joiners and variation selectors, and accents', () => {
    for (const name of ['👨‍👩‍👧‍👦 Fam', '❤️ Quiz', '🏴󠁧󠁢󠁥󠁮󠁧󠁿 England', 'Les Misérables', 'Zoë']) {
      expect(isValidTeamName(normalizeTeamName(name))).toBe(true);
    }
  });

  it('folds look-alike forms, so full-width letters cannot copy another name', () => {
    expect(teamNameKey('ＱＵＩＺ')).toBe(teamNameKey('quiz'));
  });
});

describe('teamNameKey', () => {
  it('makes names that differ only by case or spacing collide', () => {
    expect(teamNameKey('Quiz Rascals')).toBe(teamNameKey('  quiz   RASCALS '));
  });

  it('keeps genuinely different names apart', () => {
    expect(teamNameKey('Quiz Rascals')).not.toBe(teamNameKey('Quiz Rascal'));
  });
});
