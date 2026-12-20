/**
 * Questions: how the Host sets one up, which answers fit it, which are right,
 * and what each Team scores when it is Revealed. See docs/specs/question-loop.md.
 */
import { z } from 'zod';

export const ANSWER_TYPES = ['letters', 'multiple', 'numbers'] as const;
export type AnswerType = (typeof ANSWER_TYPES)[number];

export const MIN_TIMER_SECONDS = 5;
export const MAX_TIMER_SECONDS = 120;
export const MAX_POINTS = 100;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;
export const MAX_NUMBER_DIGITS = 10;
export const MAX_QUESTION_TEXT_LENGTH = 300;
export const MAX_ANSWER_TEXT_LENGTH = 200;
export const MAX_OPTION_LENGTH = 100;
export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export interface QuestionSettings {
  points: number;
  /** Extra Points for the first correct answer; 0 turns it off. */
  fastestBonus: number;
  timerSeconds: number;
  evilMode: boolean;
}

/** What the first Question of a Game starts with (the legacy defaults). */
export const DEFAULT_QUESTION_SETTINGS: QuestionSettings = {
  points: 3,
  fastestBonus: 3,
  timerSeconds: 15,
  evilMode: false,
};

const LETTER = /^[A-Z]$/;
const DIGITS = new RegExp(`^\\d{1,${String(MAX_NUMBER_DIGITS)}}$`);

const common = {
  /** May be empty: the Host can read the Question aloud instead. */
  text: z.string().trim().max(MAX_QUESTION_TEXT_LENGTH),
  points: z.int().min(0).max(MAX_POINTS),
  fastestBonus: z.int().min(0).max(MAX_POINTS),
  timerSeconds: z.int().min(MIN_TIMER_SECONDS).max(MAX_TIMER_SECONDS),
  evilMode: z.boolean(),
};

/** What the Host sends to open a Question. Validate it with {@link parseQuestionSetup}. */
export const QuestionSetupInputSchema = z
  .discriminatedUnion('answerType', [
    z.object({
      ...common,
      answerType: z.literal('letters'),
      answerKey: z.string().trim().toUpperCase().regex(LETTER),
      answerText: z.string().trim().min(1).max(MAX_ANSWER_TEXT_LENGTH),
    }),
    z.object({
      ...common,
      answerType: z.literal('multiple'),
      options: z
        .array(z.string().trim().min(1).max(MAX_OPTION_LENGTH))
        .min(MIN_OPTIONS)
        .max(MAX_OPTIONS),
      answerKey: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-F]$/),
    }),
    z.object({
      ...common,
      answerType: z.literal('numbers'),
      answerKey: z.string().trim().regex(DIGITS),
    }),
  ])
  .refine(
    (setup) =>
      setup.answerType !== 'multiple' || optionIndex(setup.answerKey) < setup.options.length,
    { error: 'The Answer Key must be one of the options', path: ['answerKey'] },
  )
  .transform((setup) => {
    switch (setup.answerType) {
      case 'letters':
        return setup;
      case 'multiple':
        return { ...setup, answerText: setup.options[optionIndex(setup.answerKey)] ?? '' };
      case 'numbers': {
        const answerKey = canonicalNumber(setup.answerKey);
        return { ...setup, answerKey, answerText: answerKey };
      }
    }
  });

/** A valid, tidied Question: every Answer Type has an Answer Key and an Answer Text. */
export type QuestionSetup = z.output<typeof QuestionSetupInputSchema>;

export type ParseQuestionResult =
  { ok: true; setup: QuestionSetup } | { ok: false; error: 'invalid-question' };

export function parseQuestionSetup(input: unknown): ParseQuestionResult {
  const parsed = QuestionSetupInputSchema.safeParse(input);
  return parsed.success
    ? { ok: true, setup: parsed.data }
    : { ok: false, error: 'invalid-question' };
}

export function settingsOf(setup: QuestionSetup): QuestionSettings {
  const { points, fastestBonus, timerSeconds, evilMode } = setup;
  return { points, fastestBonus, timerSeconds, evilMode };
}

/** The first A–Z letter of an answer, ignoring accents: "Édith Piaf" gives "E". */
export function firstLetter(text: string): string {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  return /[A-Z]/.exec(plain)?.[0] ?? '';
}

function optionIndex(letter: string): number {
  return OPTION_LETTERS.indexOf(letter as (typeof OPTION_LETTERS)[number]);
}

/** Leading zeros don't change a number: "007" is 7. Ten digits fit a double exactly. */
function canonicalNumber(digits: string): string {
  return String(Number(digits));
}

/** Q and V share a button on the Answer Pad, as do X and Z. */
function letterButton(letter: string): string {
  if (letter === 'V') return 'Q';
  if (letter === 'Z') return 'X';
  return letter;
}

/** Puts a Team's answer in canonical form, or returns undefined if it can't fit the Question. */
export function normalizeAnswer(setup: QuestionSetup, raw: string): string | undefined {
  const answer = raw.trim().toUpperCase();
  switch (setup.answerType) {
    case 'letters':
      return LETTER.test(answer) ? answer : undefined;
    case 'multiple':
      return optionIndex(answer) >= 0 && optionIndex(answer) < setup.options.length
        ? answer
        : undefined;
    case 'numbers':
      return DIGITS.test(answer) ? answer : undefined;
  }
}

export function isValidAnswer(setup: QuestionSetup, raw: string): boolean {
  return normalizeAnswer(setup, raw) !== undefined;
}

/** Whether a (valid) answer is right. */
export function answerMatches(setup: QuestionSetup, answer: string): boolean {
  switch (setup.answerType) {
    case 'letters':
      return letterButton(answer) === letterButton(setup.answerKey);
    case 'multiple':
      return answer === setup.answerKey;
    case 'numbers':
      return canonicalNumber(answer) === canonicalNumber(setup.answerKey);
  }
}

export type Outcome = 'correct' | 'wrong' | 'no-answer';

export interface TeamResult {
  teamId: string;
  answer: string | null;
  outcome: Outcome;
  /** Points gained (or lost, in Evil Mode) on this Question, Fastest Bonus included. */
  points: number;
  fastest: boolean;
}

/**
 * Scores a Question at its reveal. `submissions` are in the order the server
 * received them, which decides the Fastest Bonus. Results follow `teamIds`.
 */
export function scoreQuestion(
  setup: QuestionSetup,
  submissions: readonly { teamId: string; answer: string }[],
  teamIds: readonly string[],
): TeamResult[] {
  const answers = new Map(submissions.map((s) => [s.teamId, s.answer]));
  const fastestTeamId =
    setup.fastestBonus > 0
      ? submissions.find((s) => answerMatches(setup, s.answer))?.teamId
      : undefined;

  return teamIds.map((teamId) => {
    const answer = answers.get(teamId) ?? null;
    if (answer === null) return { teamId, answer, outcome: 'no-answer', points: 0, fastest: false };
    if (!answerMatches(setup, answer)) {
      const points = setup.evilMode ? -setup.points : 0;
      return { teamId, answer, outcome: 'wrong', points, fastest: false };
    }
    const fastest = teamId === fastestTeamId;
    const points = setup.points + (fastest ? setup.fastestBonus : 0);
    return { teamId, answer, outcome: 'correct', points, fastest };
  });
}

/** An answer the Host can see before the reveal. */
export interface TeamAnswer {
  teamId: string;
  answer: string;
  correct: boolean;
}

export type QuestionStatus = 'open' | 'closed' | 'revealed' | 'cancelled';

export type AnswerResult =
  { ok: true } | { ok: false; error: 'question-closed' | 'already-answered' | 'invalid-answer' };

/**
 * One Question as it is played: Open → Closed → Revealed, or Cancelled before
 * the reveal. A Draft lives on the Host Screen; the Question starts when sent.
 */
export class Question {
  readonly number: number;
  readonly setup: QuestionSetup;
  readonly closesAt: number;
  #status: QuestionStatus = 'open';
  /** In the order the server received them. */
  readonly #answers = new Map<string, string>();
  #results: TeamResult[] | undefined;

  constructor(number: number, setup: QuestionSetup, now: number) {
    this.number = number;
    this.setup = setup;
    this.closesAt = now + setup.timerSeconds * 1000;
  }

  get status(): QuestionStatus {
    return this.#status;
  }

  /** Set once Revealed. */
  get results(): readonly TeamResult[] | undefined {
    return this.#results;
  }

  answer(teamId: string, raw: string, now: number): AnswerResult {
    this.closeIfDue(now);
    if (this.#status !== 'open') return { ok: false, error: 'question-closed' };
    if (this.#answers.has(teamId)) return { ok: false, error: 'already-answered' };
    const answer = normalizeAnswer(this.setup, raw);
    if (answer === undefined) return { ok: false, error: 'invalid-answer' };
    this.#answers.set(teamId, answer);
    return { ok: true };
  }

  answerOf(teamId: string): string | undefined {
    return this.#answers.get(teamId);
  }

  /** Discards a removed Team's answer, so it can't win the Fastest Bonus. Results already Revealed stay. */
  withdraw(teamId: string): void {
    this.#answers.delete(teamId);
  }

  answeredTeamIds(): string[] {
    return [...this.#answers.keys()];
  }

  /** Each answer so far and whether it's right, in arrival order. For the Host only. */
  answersSoFar(): TeamAnswer[] {
    return [...this.#answers].map(([teamId, answer]) => ({
      teamId,
      answer,
      correct: answerMatches(this.setup, answer),
    }));
  }

  /** Closes the Question once its timer has run out. Returns whether it changed. */
  closeIfDue(now: number): boolean {
    return now >= this.closesAt ? this.close() : false;
  }

  /** Stops answering (timer or Host). Returns whether it changed. */
  close(): boolean {
    if (this.#status !== 'open') return false;
    this.#status = 'closed';
    return true;
  }

  /** Scores a Closed Question for these Teams; undefined if it isn't Closed. */
  reveal(teamIds: readonly string[]): TeamResult[] | undefined {
    if (this.#status !== 'closed') return undefined;
    const submissions = [...this.#answers].map(([teamId, answer]) => ({ teamId, answer }));
    this.#results = scoreQuestion(this.setup, submissions, teamIds);
    this.#status = 'revealed';
    return this.#results;
  }

  /** Abandons an Open or Closed Question: its answers are discarded and nobody scores. */
  cancel(): boolean {
    if (this.#status !== 'open' && this.#status !== 'closed') return false;
    this.#answers.clear();
    this.#status = 'cancelled';
    return true;
  }
}
