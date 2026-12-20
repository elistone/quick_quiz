import type { HostState, OpenQuestionRequest, TeamState } from '@quick-quiz/game';
import { describe, expect, it } from 'vitest';
import { connect, hostAGame, joinAs, next, startServer, type Client } from './test-support.ts';

/**
 * Resolves with the first state that matches. Earlier broadcasts may still be
 * in flight, so waiting for "the next" message would be racy.
 */
function stateWhere<E extends 'host:state' | 'team:state'>(
  socket: Client,
  event: E,
  match: (state: E extends 'host:state' ? HostState : TeamState) => boolean,
) {
  type State = E extends 'host:state' ? HostState : TeamState;
  return new Promise<State>((resolve) => {
    const listener = (state: State) => {
      if (!match(state)) return;
      socket.off(event, listener as never);
      resolve(state);
    };
    socket.on(event, listener as never);
  });
}

const questionIs = (status: string) => (state: HostState | TeamState) =>
  state.question?.status === status;

/** A clock and timer the test moves by hand, so a 15 s Question takes no time. */
function fakeClock() {
  let time = 1_000_000;
  const timers: { at: number; callback: () => void; cancelled: boolean }[] = [];
  return {
    now: () => time,
    schedule: (callback: () => void, delayMs: number) => {
      const timer = { at: time + delayMs, callback, cancelled: false };
      timers.push(timer);
      return () => {
        timer.cancelled = true;
      };
    },
    /** Moves time on without running timers, as if the timer callback were late. */
    jump(ms: number) {
      time += ms;
    },
    /** Moves time on and runs every timer that is due. */
    advance(ms: number) {
      time += ms;
      for (const timer of timers.splice(0)) {
        if (timer.cancelled) continue;
        if (timer.at <= time) timer.callback();
        else timers.push(timer);
      }
    },
    pending: () => timers.filter((timer) => !timer.cancelled).length,
  };
}

const lionheart: OpenQuestionRequest = {
  answerType: 'letters',
  text: 'Which English king was called the Lionheart?',
  answerText: 'Richard I',
  answerKey: 'R',
  points: 3,
  fastestBonus: 3,
  timerSeconds: 15,
  evilMode: false,
};

type TeamClient = Client & { teamId: string; teamToken: string };

async function team(url: string, gameCode: string, name: string): Promise<TeamClient> {
  const { team: socket, joined } = await joinAs(url, gameCode, name);
  if (!joined.ok) throw new Error(joined.error);
  return Object.assign(socket, { teamId: joined.teamId, teamToken: joined.teamToken });
}

/** A Game with a Host and two Teams, on a fake clock. */
async function gameWithTeams() {
  const clock = fakeClock();
  const { url } = await startServer({ now: clock.now, schedule: clock.schedule });
  const { host, gameCode, hostToken } = await hostAGame(url);
  const ants = await team(url, gameCode, 'Ants');
  const bees = await team(url, gameCode, 'Bees');
  return { url, clock, host, gameCode, hostToken, ants, bees };
}

/** Opens the Question and waits until a Team's phone shows it. */
async function open(host: Client, phone: Client, request = lionheart) {
  const shown = stateWhere(phone, 'team:state', questionIs('open'));
  expect(await host.emitWithAck('host:question:open', request)).toEqual({ ok: true });
  return shown;
}

describe('asking a Question', () => {
  it('sends phones the Question, but not the answer', async () => {
    const { host, ants, clock } = await gameWithTeams();
    const hostState = stateWhere(host, 'host:state', questionIs('open'));

    const phone = await open(host, ants);
    expect(phone.question).toMatchObject({
      number: 1,
      text: 'Which English king was called the Lionheart?',
      closesAt: clock.now() + 15_000,
      yourAnswer: null,
    });
    expect(phone.serverTime).toBe(clock.now());
    expect(JSON.stringify(phone)).not.toContain('Richard');
    expect((await hostState).question?.setup.answerText).toBe('Richard I');
  });

  it('refuses a Question that breaks the rules', async () => {
    const { host } = await gameWithTeams();
    expect(await host.emitWithAck('host:question:open', { ...lionheart, answerText: '' })).toEqual({
      ok: false,
      error: 'invalid-question',
    });
  });

  it('only lets the Host run Questions', async () => {
    const { host, ants } = await gameWithTeams();
    const notAuthorized = { ok: false, error: 'not-authorized' };
    expect(await ants.emitWithAck('host:question:open', lionheart)).toEqual(notAuthorized);

    await open(host, ants);
    expect(await ants.emitWithAck('host:question:close')).toEqual(notAuthorized);
    expect(await ants.emitWithAck('host:question:reveal')).toEqual(notAuthorized);
    expect(await ants.emitWithAck('host:question:cancel')).toEqual(notAuthorized);
    expect(await ants.emitWithAck('host:score:adjust', { teamId: ants.teamId, delta: 5 })).toEqual(
      notAuthorized,
    );
    expect(await ants.emitWithAck('host:leaderboard', { shown: true })).toEqual(notAuthorized);
  });

  it('only takes answers from Teams', async () => {
    const { host, ants } = await gameWithTeams();
    await open(host, ants);
    expect(await host.emitWithAck('team:answer', { answer: 'R' })).toEqual({
      ok: false,
      error: 'not-authorized',
    });
  });
});

describe('answering', () => {
  it('shows the Host every answer and each Team only its own', async () => {
    const { host, ants, bees } = await gameWithTeams();
    await open(host, ants);

    const hostState = stateWhere(
      host,
      'host:state',
      (s) => s.question?.answeredTeamIds.length === 1,
    );
    const beesState = stateWhere(bees, 'team:state', (s) => s.question?.yourAnswer != null);
    const antsState = stateWhere(ants, 'team:state', () => true);
    expect(await bees.emitWithAck('team:answer', { answer: 's' })).toEqual({ ok: true });

    const hostView = await hostState;
    expect(hostView.question?.answeredTeamIds).toEqual([bees.teamId]);
    expect(hostView.question?.answers).toEqual([
      { teamId: bees.teamId, answer: 'S', correct: false },
    ]);
    expect((await beesState).question?.yourAnswer).toBe('S');
    const antsView = await antsState;
    expect(antsView.question?.yourAnswer).toBeNull();
    expect(JSON.stringify(antsView)).not.toContain('"S"');
  });

  it('takes one answer per Team, and only answers that fit', async () => {
    const { host, ants, bees } = await gameWithTeams();
    await open(host, ants);
    expect(await ants.emitWithAck('team:answer', { answer: 'R' })).toEqual({ ok: true });
    expect(await ants.emitWithAck('team:answer', { answer: 'S' })).toEqual({
      ok: false,
      error: 'already-answered',
    });
    expect(await bees.emitWithAck('team:answer', { answer: '42' })).toEqual({
      ok: false,
      error: 'invalid-answer',
    });
    expect(await bees.emitWithAck('team:answer', { answer: 'R'.repeat(100) })).toEqual({
      ok: false,
      error: 'invalid-request',
    });
  });

  it('closes the Question when the server’s timer runs out', async () => {
    const { host, ants, clock } = await gameWithTeams();
    await open(host, ants);

    const closed = stateWhere(ants, 'team:state', questionIs('closed'));
    clock.advance(15_000);
    await closed;
    expect(await ants.emitWithAck('team:answer', { answer: 'R' })).toEqual({
      ok: false,
      error: 'question-closed',
    });
  });

  it('refuses an answer after the deadline even if the timer is late, and tells everyone', async () => {
    const { host, ants, clock } = await gameWithTeams();
    await open(host, ants);

    const closed = stateWhere(host, 'host:state', questionIs('closed'));
    clock.jump(15_000);
    expect(await ants.emitWithAck('team:answer', { answer: 'R' })).toEqual({
      ok: false,
      error: 'question-closed',
    });
    await closed;
    expect(clock.pending()).toBe(0);
  });

  it('does not re-send state for answers to a Question that is already Closed', async () => {
    const { host, ants } = await gameWithTeams();
    await open(host, ants);
    await host.emitWithAck('host:question:close');
    // Wait until the close has reached the Host, then count what follows.
    await host.emitWithAck('host:question:close');
    let sent = 0;
    host.on('host:state', () => sent++);

    for (let i = 0; i < 3; i++) {
      expect(await ants.emitWithAck('team:answer', { answer: 'R' })).toEqual({
        ok: false,
        error: 'question-closed',
      });
    }
    // A Host round trip: anything the server sent the Host before it has arrived.
    await host.emitWithAck('host:question:close');
    expect(sent).toBe(0);
  });

  it('lets the Host reveal once the deadline has passed, even if the timer is late', async () => {
    const { host, ants, clock } = await gameWithTeams();
    await open(host, ants);
    clock.jump(15_000);
    expect(await host.emitWithAck('host:question:reveal')).toEqual({ ok: true });
    expect(clock.pending()).toBe(0);
  });

  it('lets the Host close early, and stops the timer', async () => {
    const { host, ants, clock } = await gameWithTeams();
    await open(host, ants);
    expect(clock.pending()).toBe(1);
    expect(await host.emitWithAck('host:question:close')).toEqual({ ok: true });
    expect(clock.pending()).toBe(0);
  });
});

describe('revealing and scoring', () => {
  it('shows each phone its result and the Answer Text, and updates Scores', async () => {
    const { host, ants, bees } = await gameWithTeams();
    await open(host, ants);
    await bees.emitWithAck('team:answer', { answer: 'R' });
    await ants.emitWithAck('team:answer', { answer: 'S' });
    await host.emitWithAck('host:question:close');

    const antsState = stateWhere(ants, 'team:state', questionIs('revealed'));
    const beesState = stateWhere(bees, 'team:state', questionIs('revealed'));
    expect(await host.emitWithAck('host:question:reveal')).toEqual({ ok: true });

    expect((await antsState).question?.reveal).toEqual({
      answerKey: 'R',
      answerText: 'Richard I',
      outcome: 'wrong',
      points: 0,
      fastestTeamName: 'Bees',
      youWereFastest: false,
    });
    expect((await beesState).you).toMatchObject({ name: 'Bees', score: 6, rank: 1 });
  });

  it('won’t reveal an Open Question', async () => {
    const { host, ants } = await gameWithTeams();
    await open(host, ants);
    expect(await host.emitWithAck('host:question:reveal')).toEqual({
      ok: false,
      error: 'question-open',
    });
  });

  it('cancels a Question and its timer, scoring nobody', async () => {
    const { host, ants, clock } = await gameWithTeams();
    await open(host, ants);
    await ants.emitWithAck('team:answer', { answer: 'R' });

    const cancelled = stateWhere(ants, 'team:state', questionIs('cancelled'));
    expect(await host.emitWithAck('host:question:cancel')).toEqual({ ok: true });
    expect((await cancelled).you.score).toBe(0);
    expect(clock.pending()).toBe(0);
  });
});

describe('Scores and the Leaderboard', () => {
  it('applies a Score Adjustment straight away', async () => {
    const { host, ants } = await gameWithTeams();
    const adjusted = stateWhere(ants, 'team:state', (s) => s.you.score === -4);
    expect(await host.emitWithAck('host:score:adjust', { teamId: ants.teamId, delta: -4 })).toEqual(
      { ok: true },
    );
    await adjusted;
  });

  it('refuses a Score Adjustment that is not a whole, non-zero number in range', async () => {
    const { host, ants } = await gameWithTeams();
    for (const delta of [0, 1.5, 5000]) {
      expect(await host.emitWithAck('host:score:adjust', { teamId: ants.teamId, delta })).toEqual({
        ok: false,
        error: 'invalid-request',
      });
    }
  });

  it('shows phones the Leaderboard only while the Host shows it', async () => {
    const { host, ants } = await gameWithTeams();
    const shown = stateWhere(ants, 'team:state', (s) => s.leaderboard !== undefined);
    expect(await host.emitWithAck('host:leaderboard', { shown: true })).toEqual({ ok: true });
    expect((await shown).leaderboard?.map((t) => t.name)).toEqual(['Ants', 'Bees']);

    const hidden = stateWhere(ants, 'team:state', (s) => s.leaderboard === undefined);
    expect(await host.emitWithAck('host:leaderboard', { shown: false })).toEqual({ ok: true });
    await hidden;
  });
});

describe('disconnects and the end of a Game', () => {
  it('keeps the timer running while the Host is away, then resumes the Host where it was', async () => {
    const { url, host, gameCode, hostToken, ants, clock } = await gameWithTeams();
    await open(host, ants);
    host.disconnect();

    const closed = stateWhere(ants, 'team:state', questionIs('closed'));
    clock.advance(15_000);
    await closed;

    const back = await connect(url);
    const state = stateWhere(back, 'host:state', () => true);
    expect(await back.emitWithAck('host:resume', { gameCode, token: hostToken })).toMatchObject({
      ok: true,
    });
    expect((await state).question).toMatchObject({ number: 1, status: 'closed' });
  });

  it('shows a Team that rejoins its own answer', async () => {
    const { url, host, gameCode, ants } = await gameWithTeams();
    await open(host, ants);
    await ants.emitWithAck('team:answer', { answer: 'Q' });
    ants.disconnect();

    const again = await connect(url);
    const state = stateWhere(again, 'team:state', () => true);
    await again.emitWithAck('team:resume', { gameCode, token: ants.teamToken });
    expect((await state).question?.yourAnswer).toBe('Q');
  });

  it('sends everyone the final Leaderboard before the Game ends', async () => {
    const { host, ants, clock } = await gameWithTeams();
    await open(host, ants);

    const final = stateWhere(ants, 'team:state', (s) => s.status === 'ended');
    const ended = next(ants, 'game:ended');
    expect(await host.emitWithAck('host:end')).toEqual({ ok: true });
    const view = await final;
    expect(view.leaderboard?.map((t) => t.name)).toEqual(['Ants', 'Bees']);
    expect(view.question?.status).toBe('cancelled');
    await ended;
    expect(clock.pending()).toBe(0);
  });
});
