/**
 * Lobby rules for one live Game: who has joined, who is connected, and when
 * the Game counts as idle. Pure and in-memory (ADR-0002); the server wraps it.
 */
import type { ErrorCode, GameStatus, LobbyState, LobbyTeam } from './protocol.ts';
import { isValidTeamName, normalizeTeamName, teamNameKey } from './team-name.ts';

/** A Game with no activity for this long is closed by the server. */
export const GAME_IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000;
/** A Game nobody has joined is closed sooner, so abandoned Games don't pile up. */
export const EMPTY_GAME_TIMEOUT_MS = 15 * 60 * 1000;
export const MAX_TEAMS_PER_GAME = 100;

export type JoinResult =
  | { ok: true }
  | {
      ok: false;
      error: Extract<ErrorCode, 'invalid-team-name' | 'name-taken' | 'game-full' | 'game-ended'>;
    };

export class Game {
  readonly code: string;
  #status: GameStatus = 'lobby';
  #lastActivityAt: number;
  readonly #teams = new Map<string, LobbyTeam>();

  constructor(code: string, now: number) {
    this.code = code;
    this.#lastActivityAt = now;
  }

  get status(): GameStatus {
    return this.#status;
  }

  hasTeam(teamId: string): boolean {
    return this.#teams.has(teamId);
  }

  join(teamId: string, rawName: string, now: number): JoinResult {
    if (this.#status === 'ended') return { ok: false, error: 'game-ended' };
    const name = normalizeTeamName(rawName);
    if (!isValidTeamName(name)) return { ok: false, error: 'invalid-team-name' };
    const key = teamNameKey(name);
    for (const team of this.#teams.values()) {
      if (teamNameKey(team.name) === key) return { ok: false, error: 'name-taken' };
    }
    if (this.#teams.size >= MAX_TEAMS_PER_GAME) return { ok: false, error: 'game-full' };

    this.#teams.set(teamId, { id: teamId, name, connected: true });
    this.touch(now);
    return { ok: true };
  }

  setConnected(teamId: string, connected: boolean, now: number): void {
    const team = this.#teams.get(teamId);
    if (!team) return;
    team.connected = connected;
    this.touch(now);
  }

  end(now: number): void {
    this.#status = 'ended';
    this.touch(now);
  }

  /** Records activity (any Host or Team intent) for the idle timeout. */
  touch(now: number): void {
    this.#lastActivityAt = Math.max(this.#lastActivityAt, now);
  }

  isIdle(now: number): boolean {
    const timeout = this.#teams.size === 0 ? EMPTY_GAME_TIMEOUT_MS : GAME_IDLE_TIMEOUT_MS;
    return now - this.#lastActivityAt >= timeout;
  }

  view(): LobbyState {
    return {
      gameCode: this.code,
      status: this.#status,
      teams: [...this.#teams.values()].map((team) => ({ ...team })),
    };
  }
}
