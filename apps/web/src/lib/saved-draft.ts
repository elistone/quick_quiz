/**
 * Keeps the Host's unsent Draft in this browser, so a refresh doesn't lose a
 * half-typed Question. Tied to one Game: a new Game starts with a blank Draft.
 */
import { parseDraft, type QuestionDraft } from './question-draft.ts';

const KEY = 'quick-quiz.host-draft';

export function loadDraft(
  gameCode: string,
  storage: Storage = localStorage,
): QuestionDraft | undefined {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as { gameCode?: unknown; draft?: unknown };
    return saved.gameCode === gameCode ? parseDraft(saved.draft) : undefined;
  } catch {
    return undefined;
  }
}

export function saveDraft(gameCode: string, draft: QuestionDraft, storage: Storage = localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify({ gameCode, draft }));
  } catch {
    // Private mode or full storage: the Draft just won't survive a refresh.
  }
}

export function clearDraft(storage: Storage = localStorage) {
  try {
    storage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
