import { DEFAULT_QUESTION_SETTINGS } from '@quick-quiz/game';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  afterSending,
  clearSavedQuiz,
  draftFromQuiz,
  loadQuiz,
  loadSavedQuiz,
  moveTo,
  saveQuiz,
  type LoadedQuiz,
} from './loaded-quiz.ts';
import { checkDraft } from './question-draft.ts';

const contents = JSON.stringify({
  questions: [
    { type: 'letters', question: 'Largest land mammal?', answer: 'Elephant' },
    { type: 'multiple', question: 'Capital of Norway?', options: ['Bergen', 'Oslo'], answer: 'B' },
    { type: 'numbers', question: 'Legs on a crab?', answer: '10' },
  ],
});

let quiz: LoadedQuiz;
beforeEach(() => {
  localStorage.clear();
  const result = loadQuiz('pub.json', contents);
  if (!result.ok) throw new Error(result.reason);
  quiz = result.quiz;
});

describe('stepping through a Quiz', () => {
  it('moves to the next Question after each send, then to a blank Draft', () => {
    expect(quiz.position).toBe(0);
    quiz = afterSending(quiz);
    expect(quiz).toMatchObject({ position: 1, asked: [0] });
    quiz = afterSending(afterSending(quiz));
    expect(quiz).toMatchObject({ position: null, asked: [0, 1, 2] });
    expect(draftFromQuiz(quiz, DEFAULT_QUESTION_SETTINGS)).toBeUndefined();
  });

  it('skips Questions already asked out of order', () => {
    quiz = afterSending(moveTo(quiz, 1));
    quiz = afterSending(moveTo(quiz, 0));
    expect(quiz).toMatchObject({ position: 2, asked: [1, 0] });
  });

  it('returns to the Quiz after a Question of the Host’s own', () => {
    quiz = afterSending(quiz);
    quiz = afterSending(moveTo(quiz, null));
    expect(quiz).toMatchObject({ position: 1, asked: [0] });
  });

  it('makes Drafts that are ready to send, with the last Question’s settings', () => {
    const settings = { ...DEFAULT_QUESTION_SETTINGS, points: 5 };
    const requests = [0, 1, 2].map((position) => {
      const draft = draftFromQuiz(moveTo(quiz, position), settings);
      return draft && checkDraft(draft);
    });
    expect(requests).toMatchObject([
      { ok: true, request: { answerKey: 'E', answerText: 'Elephant', points: 5 } },
      { ok: true, request: { answerKey: 'B', options: ['Bergen', 'Oslo'] } },
      { ok: true, request: { answerKey: '10' } },
    ]);
  });
});

describe('keeping a Quiz through a refresh', () => {
  it('only gives it back to the same Game', () => {
    saveQuiz('BCDF', afterSending(quiz));
    expect(loadSavedQuiz('BCDF')).toMatchObject({ name: 'pub.json', position: 1 });
    expect(loadSavedQuiz('GHJK')).toBeUndefined();
    clearSavedQuiz();
    expect(loadSavedQuiz('BCDF')).toBeUndefined();
  });

  it('ignores corrupt data', () => {
    localStorage.setItem('quick-quiz.host-quiz', '{oops');
    expect(loadSavedQuiz('BCDF')).toBeUndefined();
  });
});
