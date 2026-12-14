import { describe, expect, it } from 'vitest';
import {
  GAME_CODE_ALPHABET,
  GAME_CODE_LENGTH,
  generateGameCode,
  isValidGameCode,
  normalizeGameCode,
} from './game-code.ts';

/** A randomIndex that replays the given indexes in order. */
function sequence(...indexes: number[]) {
  let i = 0;
  return () => {
    const next = indexes[i++];
    if (next === undefined) throw new Error('sequence exhausted');
    return next;
  };
}

const randomIndex = (exclusiveMax: number) => Math.floor(Math.random() * exclusiveMax);

describe('generateGameCode', () => {
  it('builds a code of GAME_CODE_LENGTH characters from the alphabet', () => {
    const code = generateGameCode({ randomIndex: sequence(0, 1, 2, 3), isTaken: () => false });

    expect(code).toBe(GAME_CODE_ALPHABET.slice(0, 4));
    expect(code).toHaveLength(GAME_CODE_LENGTH);
  });

  it('only ever uses consonants, never vowels or Y', () => {
    for (let i = 0; i < 500; i++) {
      const code = generateGameCode({ randomIndex, isTaken: () => false });
      expect(code).toMatch(/^[^AEIOUY]{4}$/);
      expect(isValidGameCode(code)).toBe(true);
    }
  });

  it('tries again when a code is already taken by a live Game', () => {
    const taken = new Set(['BBBB']);
    const code = generateGameCode({
      randomIndex: sequence(0, 0, 0, 0, 1, 1, 1, 1),
      isTaken: (candidate) => taken.has(candidate),
    });

    expect(code).toBe('CCCC');
  });

  it('gives up with a clear error instead of looping forever', () => {
    expect(() => generateGameCode({ randomIndex, isTaken: () => true })).toThrow(
      /no free Game Code/i,
    );
  });
});

describe('normalizeGameCode', () => {
  it('trims and upper-cases what a Team typed', () => {
    expect(normalizeGameCode('  bcdf ')).toBe('BCDF');
  });
});

describe('isValidGameCode', () => {
  it.each([
    ['BCDF', true],
    ['ZZZZ', true],
    ['BCDA', false],
    ['BCDY', false],
    ['BCD', false],
    ['BCDFG', false],
    ['bcdf', false],
    ['', false],
  ])('%j -> %s', (code, expected) => {
    expect(isValidGameCode(code)).toBe(expected);
  });
});
