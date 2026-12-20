/**
 * A Draft: the Question the Host is setting up, before it is sent. It holds
 * what the Host typed, so it can be half-finished; {@link checkDraft} turns it
 * into a request or explains what's missing.
 */
import {
  ANSWER_TYPES,
  MAX_ANSWER_TEXT_LENGTH,
  MAX_NUMBER_DIGITS,
  MAX_OPTION_LENGTH,
  MAX_OPTIONS,
  MAX_POINTS,
  MAX_QUESTION_TEXT_LENGTH,
  MAX_TIMER_SECONDS,
  MIN_OPTIONS,
  MIN_TIMER_SECONDS,
  OPTION_LETTERS,
  parseQuestionSetup,
  type AnswerType,
  type OpenQuestionRequest,
  type QuestionSettings,
} from '@quick-quiz/game';

export interface QuestionDraft {
  answerType: AnswerType;
  text: string;
  /** Letters: the Answer Key. Follows the Answer Text's first letter until the Host changes it. */
  letter: string;
  letterEdited: boolean;
  /** Letters: what the reveal shows. */
  answerText: string;
  /** Multiple Choice. */
  options: string[];
  /** Multiple Choice: index of the correct option, or -1 until one is picked. */
  correctOption: number;
  /** Numbers: the Answer Key. */
  number: string;
  points: string;
  fastestBonus: string;
  timerSeconds: string;
  evilMode: boolean;
}

/** The part of a Draft set in the Settings panel. It carries over from one Draft to the next. */
export type DraftSettings = Pick<
  QuestionDraft,
  'points' | 'fastestBonus' | 'timerSeconds' | 'evilMode'
>;

export function settingsIn(draft: QuestionDraft): DraftSettings {
  const { points, fastestBonus, timerSeconds, evilMode } = draft;
  return { points, fastestBonus, timerSeconds, evilMode };
}

export type DraftField =
  | 'text'
  | 'letter'
  | 'answerText'
  | 'options'
  | 'correctOption'
  | 'number'
  | 'points'
  | 'fastestBonus'
  | 'timerSeconds'
  | 'form';

export type DraftErrors = Partial<Record<DraftField, string>>;

export type DraftCheck =
  { ok: true; request: OpenQuestionRequest } | { ok: false; errors: DraftErrors };

/** A blank Draft that keeps the last Question's Answer Type and settings. */
export function newDraft(
  settings: QuestionSettings,
  answerType: AnswerType = 'letters',
): QuestionDraft {
  return {
    answerType,
    text: '',
    letter: '',
    letterEdited: false,
    answerText: '',
    options: ['', '', '', ''],
    correctOption: -1,
    number: '',
    points: String(settings.points),
    fastestBonus: String(settings.fastestBonus),
    timerSeconds: String(settings.timerSeconds),
    evilMode: settings.evilMode,
  };
}

export function copyDraft(draft: QuestionDraft): QuestionDraft {
  return { ...draft, options: [...draft.options] };
}

function wholeNumber(raw: string, min: number, max: number): number | undefined {
  const trimmed = raw.trim();
  if (!/^\d{1,4}$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : undefined;
}

function readSettings(settings: DraftSettings) {
  const errors: DraftErrors = {};
  const points = wholeNumber(settings.points, 0, MAX_POINTS);
  if (points === undefined) errors.points = `Enter a whole number from 0 to ${String(MAX_POINTS)}.`;
  const fastestBonus = wholeNumber(settings.fastestBonus, 0, MAX_POINTS);
  if (fastestBonus === undefined) {
    errors.fastestBonus = `Enter a whole number from 0 to ${String(MAX_POINTS)}.`;
  }
  const timerSeconds = wholeNumber(settings.timerSeconds, MIN_TIMER_SECONDS, MAX_TIMER_SECONDS);
  if (timerSeconds === undefined) {
    errors.timerSeconds = `Enter ${String(MIN_TIMER_SECONDS)} to ${String(MAX_TIMER_SECONDS)} seconds.`;
  }
  return { errors, values: { points, fastestBonus, timerSeconds } };
}

export const settingsErrors = (settings: DraftSettings): DraftErrors =>
  readSettings(settings).errors;

export function checkDraft(draft: QuestionDraft): DraftCheck {
  const { errors, values } = readSettings(draft);
  const text = draft.text.trim();
  if (text.length > MAX_QUESTION_TEXT_LENGTH) {
    errors.text = `Keep the question under ${String(MAX_QUESTION_TEXT_LENGTH)} characters.`;
  }

  let answer: Record<string, unknown> = {};
  switch (draft.answerType) {
    case 'letters': {
      const answerText = draft.answerText.trim();
      const letter = draft.letter.trim().toUpperCase();
      if (!answerText) errors.answerText = 'Type the answer, to show at the reveal.';
      else if (answerText.length > MAX_ANSWER_TEXT_LENGTH) {
        errors.answerText = `Keep the answer under ${String(MAX_ANSWER_TEXT_LENGTH)} characters.`;
      }
      if (!/^[A-Z]$/.test(letter)) errors.letter = 'Pick the letter Teams should press, A to Z.';
      answer = { answerKey: letter, answerText };
      break;
    }
    case 'multiple': {
      const options = draft.options.map((option) => option.trim());
      if (options.some((option) => !option)) errors.options = 'Every option needs text.';
      else if (options.some((option) => option.length > MAX_OPTION_LENGTH)) {
        errors.options = `Keep each option under ${String(MAX_OPTION_LENGTH)} characters.`;
      }
      if (options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
        errors.options = `Give ${String(MIN_OPTIONS)} to ${String(MAX_OPTIONS)} options.`;
      }
      const key = OPTION_LETTERS[draft.correctOption];
      if (key === undefined || draft.correctOption >= options.length) {
        errors.correctOption = 'Pick the correct option.';
      }
      answer = { options, answerKey: key ?? '' };
      break;
    }
    case 'numbers': {
      const number = draft.number.trim();
      if (!new RegExp(`^\\d{1,${String(MAX_NUMBER_DIGITS)}}$`).test(number)) {
        errors.number = `Enter a whole number of up to ${String(MAX_NUMBER_DIGITS)} digits.`;
      }
      answer = { answerKey: number };
      break;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const request = {
    answerType: draft.answerType,
    text,
    ...values,
    evilMode: draft.evilMode,
    ...answer,
  } as OpenQuestionRequest;
  // The rules package has the final say; the checks above only explain its rules.
  if (!parseQuestionSetup(request).ok) {
    return { ok: false, errors: { form: 'Check the question and try again.' } };
  }
  return { ok: true, request };
}

/** Reads a Draft back from storage, or undefined if it doesn't look like one. */
export function parseDraft(value: unknown): QuestionDraft | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const d = value as Record<string, unknown>;
  const strings = [
    'text',
    'letter',
    'answerText',
    'number',
    'points',
    'fastestBonus',
    'timerSeconds',
  ];
  if (!ANSWER_TYPES.includes(d['answerType'] as AnswerType)) return undefined;
  if (!strings.every((key) => typeof d[key] === 'string')) return undefined;
  if (typeof d['letterEdited'] !== 'boolean' || typeof d['evilMode'] !== 'boolean')
    return undefined;
  if (!Number.isInteger(d['correctOption'])) return undefined;
  const options = d['options'];
  if (!Array.isArray(options) || options.length > MAX_OPTIONS) return undefined;
  if (!options.every((option) => typeof option === 'string')) return undefined;
  return copyDraft(d as unknown as QuestionDraft);
}
