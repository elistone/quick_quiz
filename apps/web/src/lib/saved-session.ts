/**
 * The rejoin token a Host or Team keeps in this browser, so a refresh or a
 * phone waking up puts them straight back into their Game.
 */
import { normalizeGameCode, teamNameKey } from '@quick-quiz/game';

export type Role = 'host' | 'team';

export interface SavedSession {
  gameCode: string;
  token: string;
}

const key = (role: Role) => `quick-quiz.${role}-session`;

function isSavedSession(value: unknown): value is SavedSession {
  if (typeof value !== 'object' || value === null) return false;
  const { gameCode, token } = value as Record<string, unknown>;
  return typeof gameCode === 'string' && typeof token === 'string';
}

export function loadSession(role: Role, storage: Storage = localStorage): SavedSession | undefined {
  try {
    const raw = storage.getItem(key(role));
    if (!raw) return undefined;
    const parsed: unknown = JSON.parse(raw);
    return isSavedSession(parsed) ? { gameCode: parsed.gameCode, token: parsed.token } : undefined;
  } catch {
    return undefined;
  }
}

export function saveSession(role: Role, session: SavedSession, storage: Storage = localStorage) {
  try {
    storage.setItem(key(role), JSON.stringify(session));
  } catch {
    // Private mode or full storage: the game still works, it just can't rejoin after a refresh.
  }
}

export function clearSession(role: Role, storage: Storage = localStorage) {
  try {
    storage.removeItem(key(role));
  } catch {
    // Nothing to clear.
  }
}

/** A Game this phone chose to leave. Its Team keeps its name and Score, so it can come back. */
export interface LeftSession extends SavedSession {
  teamName: string;
}

const LEFT_KEY = 'quick-quiz.left-session';

/** The Team this phone left, if it is now joining the same Game under the same name. */
export function findLeftSession(
  gameCode: string,
  teamName: string,
  storage: Storage = localStorage,
): SavedSession | undefined {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(LEFT_KEY) ?? 'null');
    if (!isSavedSession(parsed) || parsed.gameCode !== normalizeGameCode(gameCode)) {
      return undefined;
    }
    const { teamName: leftName } = parsed as Partial<LeftSession>;
    if (typeof leftName !== 'string' || teamNameKey(leftName) !== teamNameKey(teamName)) {
      return undefined;
    }
    return { gameCode: parsed.gameCode, token: parsed.token };
  } catch {
    return undefined;
  }
}

export function saveLeftSession(session: LeftSession, storage: Storage = localStorage) {
  try {
    storage.setItem(LEFT_KEY, JSON.stringify(session));
  } catch {
    // Private mode or full storage: the Host can still remove the Team to free its name.
  }
}

export function clearLeftSession(storage: Storage = localStorage) {
  try {
    storage.removeItem(LEFT_KEY);
  } catch {
    // Nothing to clear.
  }
}
