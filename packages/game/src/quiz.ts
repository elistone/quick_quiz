/**
 * Reads a Quiz file: which Questions are usable, and what's wrong with the rest.
 * See docs/specs/quiz-import.md.
 */
import {
  DEFAULT_QUESTION_SETTINGS,
  MAX_ANSWER_TEXT_LENGTH,
  MAX_NUMBER_DIGITS,
  MAX_OPTION_LENGTH,
  MAX_OPTIONS,
  MAX_QUESTION_TEXT_LENGTH,
  MIN_OPTIONS,
  OPTION_LETTERS,
  firstLetter,
  parseQuestionSetup,
} from './question.ts';

export const MAX_QUIZ_QUESTIONS = 500;
export const MAX_QUIZ_FILE_BYTES = 1024 * 1024;

/** A Question as a Quiz holds it: everything but the settings, which the Host picks at play time. */
export type QuizQuestion =
  | { answerType: 'letters'; text: string; answerKey: string; answerText: string }
  | { answerType: 'multiple'; text: string; answerKey: string; options: string[] }
  | { answerType: 'numbers'; text: string; answerKey: string };

export interface QuizProblem {
  /** The Question's place in the file, from 1. */
  number: number;
  /** Never quotes the answer: the room may be watching the Host Screen. */
  reason: string;
}

export type ParseQuizResult =
  | { ok: true; questions: QuizQuestion[]; problems: QuizProblem[] }
  | { ok: false; reason: string; problems: QuizProblem[] };

const refuse = (reason: string, problems: QuizProblem[] = []): ParseQuizResult => ({
  ok: false,
  reason,
  problems,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function parseQuizFile(contents: string): ParseQuizResult {
  let file: unknown;
  try {
    file = JSON.parse(contents.replace(/^\uFEFF/, ''));
  } catch {
    return refuse('That file isn’t valid JSON.');
  }
  const list = isRecord(file) ? file['questions'] : undefined;
  if (!Array.isArray(list)) return refuse('That file has no list of questions.');
  if (list.length === 0) return refuse('That quiz has no questions in it.');
  if (list.length > MAX_QUIZ_QUESTIONS) {
    return refuse(`A quiz can have up to ${String(MAX_QUIZ_QUESTIONS)} questions.`);
  }

  const questions: QuizQuestion[] = [];
  const problems: QuizProblem[] = [];
  list.forEach((item: unknown, index) => {
    const read = readQuestion(item);
    if (typeof read === 'string') problems.push({ number: index + 1, reason: read });
    else questions.push(read);
  });
  if (questions.length === 0) return refuse('None of the questions could be used.', problems);
  return { ok: true, questions, problems };
}

/** The Question, or why it can't be used. */
function readQuestion(item: unknown): QuizQuestion | string {
  if (!isRecord(item)) return 'This isn’t a question.';
  const { type, question = '', answer } = item;
  if (typeof question !== 'string') return 'The question must be text.';
  const text = question.trim();
  if (text.length > MAX_QUESTION_TEXT_LENGTH) {
    return `The question is over ${String(MAX_QUESTION_TEXT_LENGTH)} characters.`;
  }

  const read = readAnswer(type, text, answer, item['options']);
  if (typeof read === 'string') return read;
  // The question rules have the final say; the checks here only explain them.
  return parseQuestionSetup({ ...DEFAULT_QUESTION_SETTINGS, ...read }).ok
    ? read
    : 'This question can’t be used.';
}

function readAnswer(
  type: unknown,
  text: string,
  answer: unknown,
  options: unknown,
): QuizQuestion | string {
  switch (type) {
    case 'letters': {
      const answerText = typeof answer === 'string' ? answer.trim() : '';
      if (!answerText) return 'The answer is missing.';
      if (answerText.length > MAX_ANSWER_TEXT_LENGTH) {
        return `The answer is over ${String(MAX_ANSWER_TEXT_LENGTH)} characters.`;
      }
      const answerKey = firstLetter(answerText);
      if (!answerKey) return 'The answer has no letter A to Z for Teams to press.';
      return { answerType: 'letters', text, answerKey, answerText };
    }
    case 'multiple': {
      if (!Array.isArray(options) || options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
        return `It needs ${String(MIN_OPTIONS)} to ${String(MAX_OPTIONS)} options.`;
      }
      const tidy = options.map((option) => (typeof option === 'string' ? option.trim() : ''));
      if (tidy.some((option) => !option)) return 'Every option needs text.';
      if (tidy.some((option) => option.length > MAX_OPTION_LENGTH)) {
        return `An option is over ${String(MAX_OPTION_LENGTH)} characters.`;
      }
      const answerKey = typeof answer === 'string' ? answer.trim().toUpperCase() : '';
      const letters: readonly string[] = OPTION_LETTERS.slice(0, tidy.length);
      if (!letters.includes(answerKey)) {
        return `The answer must be a letter from A to ${letters.at(-1) ?? ''}.`;
      }
      return { answerType: 'multiple', text, answerKey, options: tidy };
    }
    case 'numbers': {
      const answerKey =
        typeof answer === 'number' || typeof answer === 'string' ? String(answer).trim() : '';
      if (!new RegExp(`^\\d{1,${String(MAX_NUMBER_DIGITS)}}$`).test(answerKey)) {
        return `The answer must be a whole number of up to ${String(MAX_NUMBER_DIGITS)} digits.`;
      }
      return { answerType: 'numbers', text, answerKey };
    }
    default:
      return 'The type must be letters, multiple or numbers.';
  }
}
