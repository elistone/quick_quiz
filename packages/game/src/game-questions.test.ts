import { beforeEach, describe, expect, it } from 'vitest';
import { Game } from './game.ts';
import { DEFAULT_QUESTION_SETTINGS, parseQuestionSetup, type QuestionSetup } from './question.ts';

const T0 = 1_000_000;

function setup(overrides: Record<string, unknown> = {}): QuestionSetup {
  const parsed = parseQuestionSetup({
    ...DEFAULT_QUESTION_SETTINGS,
    answerType: 'letters',
    text: 'Which English king was called the Lionheart?',
    answerText: 'Richard I',
    answerKey: 'R',
    ...overrides,
  });
  if (!parsed.ok) throw new Error('bad test setup');
  return parsed.setup;
}

let game: Game;

beforeEach(() => {
  game = new Game('BCDF', T0);
  game.join('ants', 'Ants', T0);
  game.join('bees', 'Bees', T0);
  game.join('cats', 'Cats', T0);
});

/** Opens a Question, takes answers in order, closes and reveals it. */
function play(answers: [teamId: string, answer: string][], overrides = {}) {
  game.openQuestion(setup(overrides), T0);
  for (const [teamId, answer] of answers) game.answer(teamId, answer, T0 + 1);
  game.closeQuestion(T0 + 2);
  return game.revealQuestion(T0 + 3);
}

const scores = () => Object.fromEntries(game.hostView().teams.map((t) => [t.id, t.score]));

describe('Asking Questions', () => {
  it('opens one Question at a time, numbered from 1', () => {
    expect(game.openQuestion(setup(), T0)).toEqual({ ok: true });
    expect(game.hostView().question).toMatchObject({ number: 1, status: 'open' });
    expect(game.openQuestion(setup(), T0)).toEqual({ ok: false, error: 'question-in-progress' });

    game.closeQuestion(T0 + 1);
    expect(game.openQuestion(setup(), T0 + 2)).toEqual({
      ok: false,
      error: 'question-in-progress',
    });

    game.revealQuestion(T0 + 3);
    expect(game.openQuestion(setup(), T0 + 4)).toEqual({ ok: true });
    expect(game.hostView().question?.number).toBe(2);
  });

  it('opens a new Question after a cancelled one', () => {
    game.openQuestion(setup(), T0);
    expect(game.cancelQuestion(T0 + 1)).toEqual({ ok: true });
    expect(game.openQuestion(setup(), T0 + 2)).toEqual({ ok: true });
  });

  it('pre-fills the next Draft with the last Question’s settings', () => {
    expect(game.hostView().nextSettings).toEqual(DEFAULT_QUESTION_SETTINGS);
    game.openQuestion(setup({ points: 5, timerSeconds: 30, evilMode: true }), T0);
    expect(game.hostView().nextSettings).toEqual({
      points: 5,
      fastestBonus: 3,
      timerSeconds: 30,
      evilMode: true,
    });
  });

  it('takes answers only from Teams in the Game', () => {
    game.openQuestion(setup(), T0);
    expect(game.answer('stranger', 'R', T0 + 1)).toEqual({ ok: false, error: 'not-authorized' });
  });

  it('refuses answers when no Question is Open', () => {
    expect(game.answer('ants', 'R', T0)).toEqual({ ok: false, error: 'no-question' });
  });

  it('lets a Team that joins while a Question is Open answer it, starting at 0', () => {
    game.openQuestion(setup(), T0);
    game.join('late', 'Latecomers', T0 + 1);
    expect(game.answer('late', 'R', T0 + 2)).toEqual({ ok: true });
    expect(scores()['late']).toBe(0);
  });

  it('closes the Question when its timer runs out', () => {
    game.openQuestion(setup({ timerSeconds: 10 }), T0);
    expect(game.closeQuestionIfDue(T0 + 9_999)).toBe(false);
    expect(game.closeQuestionIfDue(T0 + 10_000)).toBe(true);
    expect(game.hostView().question?.status).toBe('closed');
  });

  it('reveals once the deadline has passed, even if the timer has not closed it yet', () => {
    game.openQuestion(setup({ timerSeconds: 10 }), T0);
    expect(game.revealQuestion(T0 + 10_000)).toEqual({ ok: true });
  });

  it('reports the current Question’s status and closing time for the server’s timer', () => {
    expect(game.currentQuestion).toBeUndefined();
    game.openQuestion(setup({ timerSeconds: 10 }), T0);
    expect(game.currentQuestion).toEqual({ status: 'open', closesAt: T0 + 10_000 });
  });

  it('reveals only a Closed Question', () => {
    game.openQuestion(setup(), T0);
    expect(game.revealQuestion(T0 + 1)).toEqual({ ok: false, error: 'question-open' });
  });

  it('cancels only before the reveal', () => {
    expect(game.cancelQuestion(T0)).toEqual({ ok: false, error: 'no-question' });
    play([]);
    expect(game.cancelQuestion(T0 + 5)).toEqual({ ok: false, error: 'no-question' });
  });

  it('refuses to open a Question once the Game has ended', () => {
    game.end(T0);
    expect(game.openQuestion(setup(), T0 + 1)).toEqual({ ok: false, error: 'game-ended' });
  });
});

describe('Scoring', () => {
  it('changes Scores at the reveal and never before', () => {
    game.openQuestion(setup(), T0);
    game.answer('ants', 'R', T0 + 1);
    game.closeQuestion(T0 + 2);
    expect(scores()).toEqual({ ants: 0, bees: 0, cats: 0 });

    game.revealQuestion(T0 + 3);
    expect(scores()).toEqual({ ants: 6, bees: 0, cats: 0 });
  });

  it('adds up over Questions, with Evil Mode and Fastest Bonus', () => {
    play([
      ['bees', 'R'],
      ['ants', 'R'],
    ]);
    play(
      [
        ['cats', 'S'],
        ['ants', 'R'],
      ],
      { evilMode: true, points: 2, fastestBonus: 1 },
    );
    expect(scores()).toEqual({ ants: 3 + 3, bees: 6, cats: -2 });
  });

  it('scores nobody for a cancelled Question', () => {
    game.openQuestion(setup(), T0);
    game.answer('ants', 'R', T0 + 1);
    game.cancelQuestion(T0 + 2);
    expect(scores()).toEqual({ ants: 0, bees: 0, cats: 0 });
  });

  it('applies Score Adjustments straight away, up or down', () => {
    expect(game.adjustScore('bees', 4, T0)).toEqual({ ok: true });
    expect(game.adjustScore('bees', -6, T0)).toEqual({ ok: true });
    expect(scores()['bees']).toBe(-2);
  });

  it.each([0, 1.5, 1001, -1001, Number.NaN])('refuses a Score Adjustment of %s', (delta) => {
    expect(game.adjustScore('bees', delta, T0)).toEqual({ ok: false, error: 'invalid-request' });
  });

  it('refuses a Score Adjustment for an unknown Team', () => {
    expect(game.adjustScore('nobody', 1, T0)).toEqual({ ok: false, error: 'not-authorized' });
  });

  it('keeps the Score of a Team that is away', () => {
    play([['ants', 'R']]);
    game.setConnected('ants', false, T0 + 10);
    expect(game.hostView().teams.find((t) => t.id === 'ants')).toMatchObject({
      score: 6,
      connected: false,
    });
  });
});

describe('Leaderboard', () => {
  it('can be shown and hidden whenever no Question is Open', () => {
    expect(game.setLeaderboardShown(true, T0)).toEqual({ ok: true });
    expect(game.hostView().leaderboardShown).toBe(true);

    game.setLeaderboardShown(false, T0);
    game.openQuestion(setup(), T0);
    expect(game.setLeaderboardShown(true, T0 + 1)).toEqual({ ok: false, error: 'question-open' });

    game.closeQuestion(T0 + 2);
    expect(game.setLeaderboardShown(true, T0 + 3)).toEqual({ ok: true });
  });

  it('is hidden when a Question opens', () => {
    game.setLeaderboardShown(true, T0);
    game.openQuestion(setup(), T0 + 1);
    expect(game.hostView().leaderboardShown).toBe(false);
  });

  it('ranks Teams for the Host', () => {
    play([['bees', 'R']]);
    expect(game.hostView().teams.map((t) => [t.name, t.rank])).toEqual([
      ['Bees', 1],
      ['Ants', 2],
      ['Cats', 2],
    ]);
  });
});

describe('What the Host Screen sees', () => {
  it('sees each answer and whether it is right while Open and Closed, but no scores', () => {
    game.openQuestion(setup(), T0);
    game.answer('bees', 'S', T0 + 1);
    game.answer('ants', 'r', T0 + 2);
    expect(game.hostView().question?.answeredTeamIds).toEqual(['bees', 'ants']);
    expect(game.hostView().question?.answers).toEqual([
      { teamId: 'bees', answer: 'S', correct: false },
      { teamId: 'ants', answer: 'R', correct: true },
    ]);

    game.closeQuestion(T0 + 3);
    expect(game.hostView().question?.answers).toHaveLength(2);
    expect(game.hostView().question?.results).toBeUndefined();
    expect(scores()).toEqual({ ants: 0, bees: 0, cats: 0 });

    game.revealQuestion(T0 + 4);
    expect(game.hostView().question?.answers).toBeUndefined();
  });

  it('keeps a removed Team’s answer off the Host Screen', () => {
    game.openQuestion(setup(), T0);
    game.answer('bees', 'S', T0 + 1);
    game.removeTeam('bees', T0 + 2);
    expect(game.hostView().question?.answers).toEqual([]);
  });

  it('sees every Team’s answer and result once Revealed', () => {
    play([
      ['bees', 'S'],
      ['ants', 'R'],
    ]);
    expect(game.hostView().question?.results).toEqual([
      { teamId: 'ants', answer: 'R', outcome: 'correct', points: 6, fastest: true },
      { teamId: 'bees', answer: 'S', outcome: 'wrong', points: 0, fastest: false },
      { teamId: 'cats', answer: null, outcome: 'no-answer', points: 0, fastest: false },
    ]);
  });
});

describe('What a phone sees', () => {
  it('sees the Question but never the Answer Key or other answers while Open', () => {
    game.openQuestion(setup(), T0);
    game.answer('bees', 'S', T0 + 1);
    game.answer('ants', 'R', T0 + 1);
    const view = game.teamView('bees');

    expect(view?.question).toEqual({
      number: 1,
      status: 'open',
      answerType: 'letters',
      text: 'Which English king was called the Lionheart?',
      evilMode: false,
      timerSeconds: 15,
      closesAt: T0 + 15_000,
      yourAnswer: 'S',
    });
    const json = JSON.stringify(view);
    expect(json).not.toContain('Richard');
    expect(json).not.toContain('"R"');
  });

  it('sees the options of a Multiple Choice Question', () => {
    game.openQuestion(
      setup({ answerType: 'multiple', options: ['Red', 'Yellow'], answerKey: 'B' }),
      T0,
    );
    const view = game.teamView('ants');
    expect(view?.question?.options).toEqual(['Red', 'Yellow']);
    expect(JSON.stringify(view)).not.toContain('answerKey');
  });

  it('still sees nothing of the answer once Closed', () => {
    game.openQuestion(setup(), T0);
    game.closeQuestion(T0 + 1);
    expect(JSON.stringify(game.teamView('ants'))).not.toContain('Richard');
  });

  it('sees its own result, the Answer Text and the fastest Team at the reveal', () => {
    play([
      ['bees', 'R'],
      ['ants', 'R'],
      ['cats', 'S'],
    ]);
    expect(game.teamView('ants')?.question?.reveal).toEqual({
      answerKey: 'R',
      answerText: 'Richard I',
      outcome: 'correct',
      points: 3,
      fastestTeamName: 'Bees',
      youWereFastest: false,
    });
    expect(game.teamView('bees')?.question?.reveal?.youWereFastest).toBe(true);
    expect(game.teamView('cats')?.question?.reveal?.outcome).toBe('wrong');
  });

  it('always sees its own Score and rank', () => {
    play([['bees', 'R']]);
    game.adjustScore('cats', 10, T0 + 5);
    expect(game.teamView('cats')?.you).toEqual({ id: 'cats', name: 'Cats', score: 10, rank: 1 });
    expect(game.teamView('bees')?.you.rank).toBe(2);
  });

  it('sees the Leaderboard only while it is shown, with public fields only', () => {
    play([['bees', 'R']]);
    expect(game.teamView('ants')?.leaderboard).toBeUndefined();

    game.setLeaderboardShown(true, T0 + 5);
    expect(game.teamView('ants')?.leaderboard?.[0]).toEqual({
      id: 'bees',
      name: 'Bees',
      score: 6,
      connected: true,
      rank: 1,
    });
  });

  it('is told when the Host cancels a Question', () => {
    game.openQuestion(setup(), T0);
    game.answer('ants', 'R', T0 + 1);
    game.cancelQuestion(T0 + 2);
    expect(game.teamView('ants')?.question).toMatchObject({
      status: 'cancelled',
      yourAnswer: null,
    });
  });

  it('has no view for a Team that is not in the Game', () => {
    expect(game.teamView('nobody')).toBeUndefined();
  });
});

describe('Ending a Game', () => {
  it('shows everyone the final Leaderboard', () => {
    play([['ants', 'R']]);
    game.end(T0 + 10);
    expect(game.teamView('cats')?.leaderboard?.map((t) => t.name)).toEqual([
      'Ants',
      'Bees',
      'Cats',
    ]);
    expect(game.hostView().leaderboardShown).toBe(true);
  });

  it('cancels a Question that was still in play, so nobody scores from it', () => {
    game.openQuestion(setup(), T0);
    game.answer('ants', 'R', T0 + 1);
    game.end(T0 + 2);
    expect(game.hostView().question?.status).toBe('cancelled');
    expect(scores()['ants']).toBe(0);
  });
});

describe('Removing a Team', () => {
  it('discards its answer in play, so the next correct Team is the fastest', () => {
    game.openQuestion(setup(), T0);
    game.answer('ants', 'R', T0 + 1);
    game.answer('bees', 'R', T0 + 2);
    expect(game.removeTeam('ants', T0 + 3)).toEqual({ ok: true });
    expect(game.hostView().question?.answeredTeamIds).toEqual(['bees']);

    game.closeQuestion(T0 + 4);
    game.revealQuestion(T0 + 5);
    expect(scores()).toEqual({ bees: 6, cats: 0 });
  });

  it('frees its name, and a new Team with that name starts from 0', () => {
    play([['ants', 'R']]);
    game.removeTeam('ants', T0 + 4);
    expect(game.teamView('ants')).toBeUndefined();
    expect(game.join('ants-2', 'Ants', T0 + 5)).toEqual({ ok: true });
    expect(scores()).toEqual({ 'ants-2': 0, bees: 0, cats: 0 });
  });

  it('says when there is no such Team', () => {
    expect(game.removeTeam('nobody', T0)).toEqual({ ok: false, error: 'team-not-found' });
  });
});
