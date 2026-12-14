/**
 * Game Codes: the short code a Team types to join a Game.
 *
 * Consonants only (no vowels, no Y) so a random code can't spell a word, and
 * no O/0 or I/1 confusion. 20^4 = 160,000 codes, plenty for one instance (ADR-0002).
 */
export const GAME_CODE_ALPHABET = 'BCDFGHJKLMNPQRSTVWXZ';
export const GAME_CODE_LENGTH = 4;

const MAX_ATTEMPTS = 100;
const VALID_GAME_CODE = new RegExp(`^[${GAME_CODE_ALPHABET}]{${String(GAME_CODE_LENGTH)}}$`);

export interface GenerateGameCodeOptions {
  /** Returns a uniformly random integer in [0, exclusiveMax). Use a CSPRNG in production. */
  randomIndex: (exclusiveMax: number) => number;
  /** Whether a live Game already uses this code. */
  isTaken: (code: string) => boolean;
}

export function generateGameCode({ randomIndex, isTaken }: GenerateGameCodeOptions): string {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let code = '';
    for (let i = 0; i < GAME_CODE_LENGTH; i++) {
      code += GAME_CODE_ALPHABET.charAt(randomIndex(GAME_CODE_ALPHABET.length));
    }
    if (!isTaken(code)) return code;
  }
  throw new Error(`No free Game Code found after ${String(MAX_ATTEMPTS)} attempts`);
}

/** Turns what a Team typed into the canonical form (trimmed, upper-case). */
export function normalizeGameCode(input: string): string {
  return input.trim().toUpperCase();
}

/** True only for a code already in canonical form; normalize user input first. */
export function isValidGameCode(code: string): boolean {
  return VALID_GAME_CODE.test(code);
}
