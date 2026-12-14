import { describe, expect, it } from 'vitest';
import { EMPTY_GAME_TIMEOUT_MS, GAME_IDLE_TIMEOUT_MS, Game, MAX_TEAMS_PER_GAME } from './lobby.ts';

const T0 = 1_000_000;

function newGame() {
  return new Game('BCDF', T0);
}

describe('Game lobby', () => {
  it('starts empty, in the lobby', () => {
    expect(newGame().view()).toEqual({ gameCode: 'BCDF', status: 'lobby', teams: [] });
  });

  it('lets Teams join with a normalized name, in join order', () => {
    const game = newGame();
    expect(game.join('t1', '  Quiz   Rascals ', T0 + 1)).toEqual({ ok: true });
    expect(game.join('t2', 'Brainiacs', T0 + 2)).toEqual({ ok: true });

    expect(game.view().teams).toEqual([
      { id: 't1', name: 'Quiz Rascals', connected: true },
      { id: 't2', name: 'Brainiacs', connected: true },
    ]);
  });

  it('refuses a name already taken in this Game, ignoring case and spacing', () => {
    const game = newGame();
    game.join('t1', 'Quiz Rascals', T0);

    expect(game.join('t2', 'quiz  RASCALS', T0)).toEqual({ ok: false, error: 'name-taken' });
    expect(game.view().teams).toHaveLength(1);
  });

  it('refuses an invalid name', () => {
    expect(newGame().join('t1', '   ', T0)).toEqual({ ok: false, error: 'invalid-team-name' });
  });

  it('refuses Teams once the Game is full', () => {
    const game = newGame();
    for (let i = 0; i < MAX_TEAMS_PER_GAME; i++)
      game.join(`t${String(i)}`, `Team ${String(i)}`, T0);

    expect(game.join('late', 'Latecomers', T0)).toEqual({ ok: false, error: 'game-full' });
  });

  it('tracks whether each Team is connected', () => {
    const game = newGame();
    game.join('t1', 'Quiz Rascals', T0);

    game.setConnected('t1', false, T0 + 5);
    expect(game.view().teams[0]?.connected).toBe(false);

    game.setConnected('t1', true, T0 + 6);
    expect(game.view().teams[0]?.connected).toBe(true);
  });

  it('refuses joins after the Host ends the Game', () => {
    const game = newGame();
    game.end(T0 + 1);

    expect(game.view().status).toBe('ended');
    expect(game.join('t1', 'Too Late', T0 + 2)).toEqual({ ok: false, error: 'game-ended' });
  });
});

describe('Game idle timeout', () => {
  it('is idle once nothing has happened for the timeout', () => {
    const game = newGame();
    game.join('t1', 'Quiz Rascals', T0);

    expect(game.isIdle(T0 + GAME_IDLE_TIMEOUT_MS - 1)).toBe(false);
    expect(game.isIdle(T0 + GAME_IDLE_TIMEOUT_MS)).toBe(true);
  });

  it('counts joins, reconnects and Host activity as activity', () => {
    const game = newGame();
    game.join('t1', 'Quiz Rascals', T0 + 1000);
    expect(game.isIdle(T0 + GAME_IDLE_TIMEOUT_MS)).toBe(false);

    game.setConnected('t1', true, T0 + 5000);
    game.touch(T0 + 9000);
    expect(game.isIdle(T0 + 9000 + GAME_IDLE_TIMEOUT_MS - 1)).toBe(false);
  });
});

describe('Empty Game timeout', () => {
  it('closes a Game nobody joined much sooner than a busy one', () => {
    const game = newGame();

    expect(game.isIdle(T0 + EMPTY_GAME_TIMEOUT_MS - 1)).toBe(false);
    expect(game.isIdle(T0 + EMPTY_GAME_TIMEOUT_MS)).toBe(true);

    const busy = newGame();
    busy.join('t1', 'Quiz Rascals', T0);
    expect(busy.isIdle(T0 + EMPTY_GAME_TIMEOUT_MS)).toBe(false);
  });
});
