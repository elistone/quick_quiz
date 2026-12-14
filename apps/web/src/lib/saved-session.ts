/**
 * The rejoin token a Host or Team keeps in this browser, so a refresh or a
 * phone waking up puts them straight back into their Game.
 */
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
