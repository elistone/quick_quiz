import { DEFAULT_QUESTION_SETTINGS, firstLetter } from '@quick-quiz/game';
import { beforeEach, describe, expect, it } from 'vitest';
import { checkDraft, newDraft, type QuestionDraft } from './question-draft.ts';
import { clearDraft, loadDraft, saveDraft } from './saved-draft.ts';
import { clockOffset, msUntil } from './server-clock.ts';

const draft = (changes: Partial<QuestionDraft>): QuestionDraft => ({
  ...newDraft(DEFAULT_QUESTION_SETTINGS),
  ...changes,
});

describe('a new Draft', () => {
  it('starts blank with the last Question’s Answer Type and settings', () => {
    const settings = { points: 5, fastestBonus: 0, timerSeconds: 30, evilMode: true };
    expect(newDraft(settings, 'numbers')).toMatchObject({
      answerType: 'numbers',
      text: '',
      number: '',
      points: '5',
      fastestBonus: '0',
      timerSeconds: '30',
      evilMode: true,
    });
  });
});

describe('the Answer Key of a Letters Question', () => {
  it('comes from the Answer Text’s first letter, ignoring accents and punctuation', () => {
    expect(firstLetter('The Beatles')).toBe('T');
    expect(firstLetter('  "édith Piaf"')).toBe('E');
    expect(firstLetter('1984')).toBe('');
  });
});

describe('checking a Draft', () => {
  it('turns a Letters Draft into a request', () => {
    expect(
      checkDraft(draft({ text: ' Who sang Help? ', letter: 'b', answerText: ' The Beatles ' })),
    ).toEqual({
      ok: true,
      request: {
        answerType: 'letters',
        text: 'Who sang Help?',
        answerKey: 'B',
        answerText: 'The Beatles',
        points: 3,
        fastestBonus: 3,
        timerSeconds: 15,
        evilMode: false,
      },
    });
  });

  it('turns a Multiple Choice Draft into a request with the correct option’s letter', () => {
    const result = checkDraft(
      draft({ answerType: 'multiple', options: ['Paris', ' Rome ', 'Oslo'], correctOption: 1 }),
    );
    expect(result).toMatchObject({
      ok: true,
      request: { answerType: 'multiple', options: ['Paris', 'Rome', 'Oslo'], answerKey: 'B' },
    });
  });

  it('turns a Numbers Draft into a request', () => {
    expect(checkDraft(draft({ answerType: 'numbers', number: '007' }))).toMatchObject({
      ok: true,
      request: { answerType: 'numbers', answerKey: '007' },
    });
  });

  it('explains each missing or out-of-range field', () => {
    const letters = checkDraft(draft({ points: '-1', fastestBonus: 'x', timerSeconds: '121' }));
    const fieldsWithErrors = (result: ReturnType<typeof checkDraft>) =>
      result.ok ? [] : Object.keys(result.errors).sort();
    expect(fieldsWithErrors(letters)).toEqual([
      'answerText',
      'fastestBonus',
      'letter',
      'points',
      'timerSeconds',
    ]);

    const multiple = checkDraft(draft({ answerType: 'multiple', options: ['Paris', ' '] }));
    expect(multiple).toEqual({
      ok: false,
      errors: { options: 'Every option needs text.', correctOption: 'Pick the correct option.' },
    });

    expect(
      fieldsWithErrors(checkDraft(draft({ answerType: 'numbers', number: '12345678901' }))),
    ).toEqual(['number']);
  });

  it('allows Points and Fastest Bonus of 0, and the timer’s limits', () => {
    const edges = draft({ letter: 'A', answerText: 'A', points: '0', fastestBonus: '0' });
    expect(checkDraft({ ...edges, timerSeconds: '5' }).ok).toBe(true);
    expect(checkDraft({ ...edges, timerSeconds: '120' }).ok).toBe(true);
    expect(checkDraft({ ...edges, timerSeconds: '4' }).ok).toBe(false);
  });

  it('refuses a correct option that was removed', () => {
    expect(
      checkDraft(draft({ answerType: 'multiple', options: ['Paris', 'Rome'], correctOption: 2 })),
    ).toMatchObject({ ok: false, errors: { correctOption: 'Pick the correct option.' } });
  });
});

describe('the saved Draft', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('survives a refresh, for the same Game only', () => {
    const saved = draft({ text: 'Half-typed' });
    saveDraft('BCDF', saved);

    expect(loadDraft('BCDF')).toEqual(saved);
    expect(loadDraft('GHJK')).toBeUndefined();
    clearDraft();
    expect(loadDraft('BCDF')).toBeUndefined();
  });

  it('ignores corrupt or foreign data instead of crashing', () => {
    localStorage.setItem('quick-quiz.host-draft', '{not json');
    expect(loadDraft('BCDF')).toBeUndefined();

    const tampered = { ...draft({}), answerType: 'buzzer' };
    localStorage.setItem(
      'quick-quiz.host-draft',
      JSON.stringify({ gameCode: 'BCDF', draft: tampered }),
    );
    expect(loadDraft('BCDF')).toBeUndefined();
  });
});

describe('the server clock', () => {
  it('counts down on the server’s time, not the device’s', () => {
    // This device's clock runs 2 s behind the server's.
    const offset = clockOffset(12_000, 10_000);
    expect(msUntil(20_000, offset, 10_000)).toBe(8000);
    expect(msUntil(20_000, offset, 30_000)).toBe(0);
  });
});
