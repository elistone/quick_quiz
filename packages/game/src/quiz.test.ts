import { describe, expect, it } from 'vitest';
import { MAX_QUIZ_QUESTIONS, parseQuizFile } from './quiz.ts';

const file = (...questions: unknown[]) => JSON.stringify({ questions });
const elephant = { type: 'letters', question: 'Largest land mammal?', answer: 'Elephant' };

/** Why a file holding this one Question is refused. */
function reasonFor(question: unknown): string | undefined {
  const result = parseQuizFile(file(question));
  return result.ok ? undefined : result.problems[0]?.reason;
}

describe('Reading a Quiz file', () => {
  it('reads all three Answer Types from the legacy format', () => {
    const result = parseQuizFile(
      file(
        { ...elephant, id: 'a1b2c3d4', options: [] },
        {
          type: 'multiple',
          question: 'Capital of Norway?',
          options: ['Bergen', ' Oslo '],
          answer: 'b',
        },
        { type: 'numbers', question: 'Legs on a crab?', answer: '10' },
        { type: 'numbers', question: 'Moons of Venus?', answer: 0 },
      ),
    );
    expect(result).toEqual({
      ok: true,
      problems: [],
      questions: [
        {
          answerType: 'letters',
          text: 'Largest land mammal?',
          answerKey: 'E',
          answerText: 'Elephant',
        },
        {
          answerType: 'multiple',
          text: 'Capital of Norway?',
          answerKey: 'B',
          options: ['Bergen', 'Oslo'],
        },
        { answerType: 'numbers', text: 'Legs on a crab?', answerKey: '10' },
        { answerType: 'numbers', text: 'Moons of Venus?', answerKey: '0' },
      ],
    });
  });

  it('accepts a file saved with a byte order mark', () => {
    expect(parseQuizFile(`\uFEFF${file(elephant)}`).ok).toBe(true);
  });

  it.each([
    ['Édith Piaf', 'E'],
    ['Daily Star (The)', 'D'],
    ['“Help!”', 'H'],
    ['Richard I/Richard the Lionheart', 'R'],
  ])('takes the Answer Key from the first letter of %s', (answer, key) => {
    const result = parseQuizFile(file({ ...elephant, answer }));
    expect(result.ok && result.questions[0]?.answerKey).toBe(key);
  });

  it('skips a broken Question, says which and why, and keeps the rest', () => {
    const result = parseQuizFile(file(elephant, { ...elephant, answer: '' }, elephant));
    expect(result).toMatchObject({
      ok: true,
      problems: [{ number: 2, reason: 'The answer is missing.' }],
    });
    expect(result.ok && result.questions).toHaveLength(2);
  });

  it.each([
    ['nonsense', 'This isn’t a question.'],
    [{ ...elephant, type: 'buzzer' }, 'The type must be letters, multiple or numbers.'],
    [{ ...elephant, question: 7 }, 'The question must be text.'],
    [{ ...elephant, question: 'x'.repeat(301) }, 'The question is over 300 characters.'],
    [{ ...elephant, answer: '1984' }, 'The answer has no letter A to Z for Teams to press.'],
    [{ type: 'multiple', question: 'Q', answer: 'A' }, 'It needs 2 to 6 options.'],
    [{ type: 'multiple', options: ['a', ''], answer: 'A' }, 'Every option needs text.'],
    [
      { type: 'multiple', options: ['a', 'b'], answer: 'C' },
      'The answer must be a letter from A to B.',
    ],
    [{ type: 'numbers', answer: '1.5' }, 'The answer must be a whole number of up to 10 digits.'],
    [{ type: 'numbers', answer: -3 }, 'The answer must be a whole number of up to 10 digits.'],
  ])('explains what is wrong with %j', (question, reason) => {
    expect(reasonFor(question)).toBe(reason);
  });

  it.each([
    ['not json', 'That file isn’t valid JSON.'],
    ['[]', 'That file has no list of questions.'],
    ['null', 'That file has no list of questions.'],
    [file(), 'That quiz has no questions in it.'],
    [
      file(...Array.from({ length: MAX_QUIZ_QUESTIONS + 1 }, () => elephant)),
      'A quiz can have up to 500 questions.',
    ],
  ])('refuses a file that is not a Quiz', (contents, reason) => {
    expect(parseQuizFile(contents)).toEqual({ ok: false, reason, problems: [] });
  });
});
