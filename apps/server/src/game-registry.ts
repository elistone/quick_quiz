import { Game, generateGameCode, isValidGameCode, normalizeGameCode } from '@quick-quiz/game';
import { newId, newToken, secureRandomIndex, tokensMatch } from './tokens.ts';

interface Entry {
  game: Game;
  /** Network address that created the Game, for the per-address cap. */
  createdBy: string;
  hostToken: string;
  teamTokens: Map<string, string>;
}

export const MAX_LIVE_GAMES = 500;

export type Lookup =
  { ok: true; game: Game } | { ok: false; error: 'invalid-game-code' | 'game-not-found' };

/** Every live Game on this instance (ADR-0002), plus the secrets that prove who is who. */
export class GameRegistry {
  readonly #games = new Map<string, Entry>();

  get size(): number {
    return this.#games.size;
  }

  /** How many live Games this address has created. */
  countCreatedBy(address: string): number {
    let count = 0;
    for (const entry of this.#games.values()) if (entry.createdBy === address) count++;
    return count;
  }

  create(now: number, createdBy: string): { game: Game; hostToken: string } | undefined {
    if (this.#games.size >= MAX_LIVE_GAMES) return undefined;
    const code = generateGameCode({
      randomIndex: secureRandomIndex,
      isTaken: (candidate) => this.#games.has(candidate),
    });
    const entry: Entry = {
      game: new Game(code, now),
      createdBy,
      hostToken: newToken(),
      teamTokens: new Map(),
    };
    this.#games.set(code, entry);
    return { game: entry.game, hostToken: entry.hostToken };
  }

  find(rawCode: string): Lookup {
    const code = normalizeGameCode(rawCode);
    if (!isValidGameCode(code)) return { ok: false, error: 'invalid-game-code' };
    const entry = this.#games.get(code);
    return entry ? { ok: true, game: entry.game } : { ok: false, error: 'game-not-found' };
  }

  isHost(code: string, token: string): boolean {
    const entry = this.#games.get(code);
    return entry !== undefined && tokensMatch(entry.hostToken, token);
  }

  /** Registers a Team's secret; returns the new Team id and token. */
  issueTeamCredentials(code: string): { teamId: string; teamToken: string } | undefined {
    const entry = this.#games.get(code);
    if (!entry) return undefined;
    const teamId = newId();
    const teamToken = newToken();
    entry.teamTokens.set(teamId, teamToken);
    return { teamId, teamToken };
  }

  revokeTeamCredentials(code: string, teamId: string): void {
    this.#games.get(code)?.teamTokens.delete(teamId);
  }

  /** Which Team a token belongs to, if any. */
  teamForToken(code: string, token: string): string | undefined {
    const entry = this.#games.get(code);
    if (!entry) return undefined;
    for (const [teamId, teamToken] of entry.teamTokens) {
      if (tokensMatch(teamToken, token)) return teamId;
    }
    return undefined;
  }

  remove(code: string): void {
    this.#games.delete(code);
  }

  /** Games that have ended or gone idle; the caller notifies sockets, then removes them. */
  expired(now: number): Game[] {
    return [...this.#games.values()]
      .map((entry) => entry.game)
      .filter((game) => game.status === 'ended' || game.isIdle(now));
  }
}
