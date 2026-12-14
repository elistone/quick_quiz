import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** An unguessable secret a Host or Team keeps to rejoin as itself. */
export function newToken(): string {
  return randomBytes(32).toString('base64url');
}

export function newId(): string {
  return randomBytes(9).toString('base64url');
}

/** Constant-time comparison so token checks don't leak timing. */
export function tokensMatch(expected: string, given: string): boolean {
  const a = createHash('sha256').update(expected).digest();
  const b = createHash('sha256').update(given).digest();
  return timingSafeEqual(a, b);
}

/** Cryptographically secure randomIndex for generateGameCode. */
export const secureRandomIndex = (exclusiveMax: number): number => randomInt(exclusiveMax);
