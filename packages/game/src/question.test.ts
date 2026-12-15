import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUESTION_SETTINGS,
  Question,
  answerMatches,
  isValidAnswer,
  parseQuestionSetup,
  scoreQuestion,
  type QuestionSetup,
} from './question.ts';

const T0 = 1_000_000;

const letters = (overrides: Partial<QuestionSetup> = {}): QuestionSetup =>
  ({
    ...DEFAULT_QUESTION_SETTINGS,
    answerType: 'letters',
    text: 'Which English king was called the Lionheart?',
    answerText: 'Richard I',
    answerKey: 'R',
    ...overrides,
  }) as QuestionSetup;

const multiple = (overrides: Partial<QuestionSetup> = {}): QuestionSetup =>
  ({
    ...DEFAULT_QUESTION_SETTINGS,
    answerType: 'multiple',
    text: 'What colour is a ripe banana?',
    options: ['Red', 'Yellow', 'Blue'],
    answerKey: 'B',
    ...overrides,
  }) as QuestionSetup;

const numbers = (overrides: Partial<QuestionSetup> = {}): QuestionSetup =>
  ({
    ...DEFAULT_QUESTION_SETTINGS,
    answerType: 'numbers',
    text: 'In which year was the Battle of Hastings?',
    answerKey: '1066',
    ...overrides,
  }) as QuestionSetup;

describe('parseQuestionSetup', () => {
  it('uses the legacy defaults: 3 Points, 3 Fastest Bonus, 15 s, Evil Mode off', () => {
    expect(DEFAULT_QUESTION_SETTINGS).toEqual({
      points: 3,
      fastestBonus: 3,
      timerSeconds: 15,
      evilMode: false,
    });
  });

  it('accepts a Letters Question and tidies its text and key', () => {
    const parsed = parseQuestionSetup(
      letters({ text: '  Lionheart? ', answerText: ' Richard I ', answerKey: 'r' }),
    );
    expect(parsed).toMatchObject({
      ok: true,
      setup: { text: 'Lionheart?', answerText: 'Richard I', answerKey: 'R' },
    });
  });

  it('requires Answer Text for a Letters Question', () => {
    expect(parseQuestionSetup(letters({ answerText: '  ' }))).toEqual({
      ok: false,
      error: 'invalid-question',
    });
  });

  it('allows the Host to leave the Question text empty and read it aloud', () => {
    expect(parseQuestionSetup(letters({ text: '' })).ok).toBe(true);
  });

  it.each([
    ['a Letters key that is not one letter', letters({ answerKey: 'RI' })],
    ['a Letters key that is not a letter', letters({ answerKey: '7' })],
    ['fewer than 2 options', multiple({ options: ['Only'], answerKey: 'A' })],
    ['more than 6 options', multiple({ options: ['1', '2', '3', '4', '5', '6', '7'] })],
    ['an empty option', multiple({ options: ['Red', ' '], answerKey: 'A' })],
    ['a key beyond the options', multiple({ answerKey: 'D' })],
    ['an empty Numbers key', numbers({ answerKey: '' })],
    ['a Numbers key with 11 digits', numbers({ answerKey: '12345678901' })],
    ['a negative Numbers key', numbers({ answerKey: '-5' })],
    ['a timer under 5 s', letters({ timerSeconds: 4 })],
    ['a timer over 120 s', letters({ timerSeconds: 121 })],
    ['fractional Points', letters({ points: 1.5 })],
    ['negative Points', letters({ points: -1 })],
    ['a negative Fastest Bonus', letters({ fastestBonus: -1 })],
    ['an unknown Answer Type', { ...letters(), answerType: 'buzzer' }],
  ])('refuses %s', (_label, setup) => {
    expect(parseQuestionSetup(setup)).toEqual({ ok: false, error: 'invalid-question' });
  });

  it('accepts a Fastest Bonus of 0, which turns it off', () => {
    expect(parseQuestionSetup(letters({ fastestBonus: 0 })).ok).toBe(true);
  });

  it('gives a Multiple Choice Question the correct option as its Answer Text', () => {
    const parsed = parseQuestionSetup(multiple({ answerKey: 'b' }));
    expect(parsed).toMatchObject({ ok: true, setup: { answerKey: 'B', answerText: 'Yellow' } });
  });

  it('gives a Numbers Question its number as its Answer Text', () => {
    const parsed = parseQuestionSetup(numbers({ answerKey: '01066' }));
    expect(parsed).toMatchObject({ ok: true, setup: { answerKey: '1066', answerText: '1066' } });
  });
});

describe('isValidAnswer', () => {
  it('takes one letter for a Letters Question', () => {
    expect(isValidAnswer(letters(), 'R')).toBe(true);
    expect(isValidAnswer(letters(), 'RR')).toBe(false);
    expect(isValidAnswer(letters(), '1')).toBe(false);
  });

  it('takes only the offered options for a Multiple Choice Question', () => {
    expect(isValidAnswer(multiple(), 'C')).toBe(true);
    expect(isValidAnswer(multiple(), 'D')).toBe(false);
  });

  it('takes 1 to 10 digits for a Numbers Question, never empty', () => {
    expect(isValidAnswer(numbers(), '0')).toBe(true);
    expect(isValidAnswer(numbers(), '1234567890')).toBe(true);
    expect(isValidAnswer(numbers(), '')).toBe(false);
    expect(isValidAnswer(numbers(), '12345678901')).toBe(false);
    expect(isValidAnswer(numbers(), '1.5')).toBe(false);
  });
});

describe('answerMatches', () => {
  it('matches the Letters key', () => {
    expect(answerMatches(letters(), 'R')).toBe(true);
    expect(answerMatches(letters(), 'S')).toBe(false);
  });

  it.each([
    ['Q', 'V'],
    ['V', 'Q'],
    ['X', 'Z'],
    ['Z', 'X'],
  ])('treats %s and %s as the same button', (key, answer) => {
    expect(answerMatches(letters({ answerKey: key }), answer)).toBe(true);
  });

  it('matches the Multiple Choice option', () => {
    expect(answerMatches(multiple(), 'B')).toBe(true);
    expect(answerMatches(multiple(), 'A')).toBe(false);
  });

  it('compares Numbers exactly as whole numbers', () => {
    expect(answerMatches(numbers(), '1066')).toBe(true);
    expect(answerMatches(numbers(), '01066')).toBe(true);
    expect(answerMatches(numbers({ answerKey: '10' }), '110')).toBe(false);
    expect(answerMatches(numbers(), '1067')).toBe(false);
  });
});

describe('scoreQuestion', () => {
  const teams = ['slow', 'fast', 'wrong', 'silent'];
  const submissions = [
    { teamId: 'wrong', answer: 'S' },
    { teamId: 'fast', answer: 'R' },
    { teamId: 'slow', answer: 'R' },
  ];

  it('gives Points for correct answers and the Fastest Bonus to the first correct one', () => {
    const results = scoreQuestion(letters({ points: 3, fastestBonus: 2 }), submissions, teams);
    expect(results).toEqual([
      { teamId: 'slow', answer: 'R', outcome: 'correct', points: 3, fastest: false },
      { teamId: 'fast', answer: 'R', outcome: 'correct', points: 5, fastest: true },
      { teamId: 'wrong', answer: 'S', outcome: 'wrong', points: 0, fastest: false },
      { teamId: 'silent', answer: null, outcome: 'no-answer', points: 0, fastest: false },
    ]);
  });

  it('takes Points off wrong answers in Evil Mode, but never for no answer', () => {
    const results = scoreQuestion(letters({ points: 3, evilMode: true }), submissions, teams);
    expect(results.find((r) => r.teamId === 'wrong')?.points).toBe(-3);
    expect(results.find((r) => r.teamId === 'silent')?.points).toBe(0);
  });

  it('leaves the Fastest Bonus out of Evil Mode', () => {
    const results = scoreQuestion(
      letters({ points: 3, fastestBonus: 2, evilMode: true }),
      submissions,
      teams,
    );
    expect(results.find((r) => r.teamId === 'fast')?.points).toBe(5);
  });

  it('names no fastest Team when the Fastest Bonus is 0', () => {
    const results = scoreQuestion(letters({ fastestBonus: 0 }), submissions, teams);
    expect(results.some((r) => r.fastest)).toBe(false);
  });

  it('names no fastest Team when nobody is right', () => {
    const results = scoreQuestion(letters({ answerKey: 'A' }), submissions, teams);
    expect(results.some((r) => r.fastest)).toBe(false);
  });
});

describe('Question', () => {
  const open = (setup: QuestionSetup = letters()) => new Question(1, setup, T0);

  it('opens with a closing time from its timer', () => {
    const question = open(letters({ timerSeconds: 20 }));
    expect(question.status).toBe('open');
    expect(question.closesAt).toBe(T0 + 20_000);
  });

  it('takes one final answer per Team', () => {
    const question = open();
    expect(question.answer('t1', 'R', T0 + 1)).toEqual({ ok: true });
    expect(question.answer('t1', 'S', T0 + 2)).toEqual({ ok: false, error: 'already-answered' });
    expect(question.answerOf('t1')).toBe('R');
  });

  it('normalises a lower-case letter', () => {
    const question = open();
    question.answer('t1', 'r', T0 + 1);
    expect(question.answerOf('t1')).toBe('R');
  });

  it('refuses an answer that does not fit the Answer Type', () => {
    expect(open().answer('t1', '7', T0 + 1)).toEqual({ ok: false, error: 'invalid-answer' });
  });

  it('refuses answers once the timer has run out, even before the server closes it', () => {
    const question = open();
    expect(question.answer('t1', 'R', question.closesAt)).toEqual({
      ok: false,
      error: 'question-closed',
    });
  });

  it('closes when due, and not before', () => {
    const question = open();
    expect(question.closeIfDue(question.closesAt - 1)).toBe(false);
    expect(question.closeIfDue(question.closesAt)).toBe(true);
    expect(question.status).toBe('closed');
  });

  it('lets the Host close early, after which answers are refused', () => {
    const question = open();
    expect(question.close()).toBe(true);
    expect(question.answer('t1', 'R', T0 + 1)).toEqual({ ok: false, error: 'question-closed' });
  });

  it('lists which Teams have answered, in arrival order', () => {
    const question = open();
    question.answer('t2', 'S', T0 + 1);
    question.answer('t1', 'R', T0 + 2);
    expect(question.answeredTeamIds()).toEqual(['t2', 't1']);
  });

  it('reveals only once closed, and is then final', () => {
    const question = open();
    question.answer('t1', 'R', T0 + 1);
    expect(question.reveal(['t1'])).toBeUndefined();

    question.close();
    expect(question.reveal(['t1'])).toEqual([
      { teamId: 't1', answer: 'R', outcome: 'correct', points: 6, fastest: true },
    ]);
    expect(question.status).toBe('revealed');
    expect(question.cancel()).toBe(false);
    expect(question.reveal(['t1'])).toBeUndefined();
  });

  it('can be cancelled while open or closed', () => {
    const openOne = open();
    expect(openOne.cancel()).toBe(true);
    expect(openOne.status).toBe('cancelled');

    const closedOne = open();
    closedOne.close();
    expect(closedOne.cancel()).toBe(true);
  });
});
