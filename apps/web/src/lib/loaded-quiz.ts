/**
 * The Quiz the Host loaded: a stack of Drafts kept in this browser, tied to one
 * Game, with how far through it the Host is. See docs/specs/quiz-import.md.
 */
import {
  OPTION_LETTERS,
  parseQuizFile,
  type QuestionSettings,
  type QuizProblem,
  type QuizQuestion,
} from '@quick-quiz/game';
import { newDraft, type QuestionDraft } from './question-draft.ts';

export interface LoadedQuiz {
  /** The file's name, to show the Host. */
  name: string;
  questions: QuizQuestion[];
  /** Questions in the file that couldn't be used. */
  problems: QuizProblem[];
  /** Index of the Question in the Draft, or null while the Host writes their own. */
  position: number | null;
  /** Indexes already sent. */
  asked: number[];
}

export type LoadQuizResult =
  { ok: true; quiz: LoadedQuiz } | { ok: false; reason: string; problems: QuizProblem[] };

export function loadQuiz(name: string, contents: string): LoadQuizResult {
  const parsed = parseQuizFile(contents);
  if (!parsed.ok) return parsed;
  const { questions, problems } = parsed;
  return { ok: true, quiz: { name, questions, problems, position: 0, asked: [] } };
}

export function moveTo(quiz: LoadedQuiz, position: number | null): LoadedQuiz {
  return { ...quiz, position };
}

/** After a send: marks the Question asked and moves on to the next one that hasn't been. */
export function afterSending(quiz: LoadedQuiz): LoadedQuiz {
  const { position, questions } = quiz;
  const asked =
    position === null || quiz.asked.includes(position) ? quiz.asked : [...quiz.asked, position];
  // The Host's own Question fits in between: carry on after the last one asked.
  const from = position ?? asked.at(-1) ?? -1;
  const next = questions.findIndex((_, index) => index > from && !asked.includes(index));
  return { ...quiz, asked, position: next < 0 ? null : next };
}

/** The Draft for where the Quiz is, with the last Question's settings; undefined for the Host's own. */
export function draftFromQuiz(
  quiz: LoadedQuiz | undefined,
  settings: QuestionSettings,
): QuestionDraft | undefined {
  const question = quiz?.position == null ? undefined : quiz.questions[quiz.position];
  if (!question) return undefined;
  const draft = { ...newDraft(settings, question.answerType), text: question.text };
  switch (question.answerType) {
    case 'letters':
      return { ...draft, letter: question.answerKey, answerText: question.answerText };
    case 'multiple':
      return {
        ...draft,
        options: [...question.options],
        correctOption: (OPTION_LETTERS as readonly string[]).indexOf(question.answerKey),
      };
    case 'numbers':
      return { ...draft, number: question.answerKey };
  }
}

const KEY = 'quick-quiz.host-quiz';

export function loadSavedQuiz(
  gameCode: string,
  storage: Storage = localStorage,
): LoadedQuiz | undefined {
  try {
    const saved = JSON.parse(storage.getItem(KEY) ?? 'null') as {
      gameCode?: unknown;
      quiz?: LoadedQuiz;
    } | null;
    // Only this app writes the key, and the server checks every Question sent, so a light check will do.
    if (saved?.gameCode !== gameCode || !Array.isArray(saved.quiz?.questions)) return undefined;
    return saved.quiz;
  } catch {
    return undefined;
  }
}

export function saveQuiz(gameCode: string, quiz: LoadedQuiz, storage: Storage = localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify({ gameCode, quiz }));
  } catch {
    // Private mode or full storage: the Quiz just won't survive a refresh.
  }
}

export function clearSavedQuiz(storage: Storage = localStorage) {
  try {
    storage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
