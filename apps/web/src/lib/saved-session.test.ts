import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearLeftSession,
  clearSession,
  findLeftSession,
  loadSession,
  saveLeftSession,
  saveSession,
} from './saved-session.ts';

beforeEach(() => {
  localStorage.clear();
});

describe('saved session', () => {
  it('round-trips per role, so hosting and playing in one browser do not clash', () => {
    saveSession('host', { gameCode: 'BCDF', token: 'host-secret' });
    saveSession('team', { gameCode: 'BCDF', token: 'team-secret' });

    expect(loadSession('host')).toEqual({ gameCode: 'BCDF', token: 'host-secret' });
    expect(loadSession('team')).toEqual({ gameCode: 'BCDF', token: 'team-secret' });
  });

  it('ignores corrupt or foreign data instead of crashing', () => {
    localStorage.setItem('quick-quiz.team-session', '{not json');
    expect(loadSession('team')).toBeUndefined();

    localStorage.setItem('quick-quiz.team-session', JSON.stringify({ gameCode: 4 }));
    expect(loadSession('team')).toBeUndefined();
  });

  it('forgets a session', () => {
    saveSession('team', { gameCode: 'BCDF', token: 't' });
    clearSession('team');

    expect(loadSession('team')).toBeUndefined();
  });
});

describe('a Game this phone left', () => {
  it('is found again only for the same Game and Team name, ignoring case', () => {
    saveLeftSession({ gameCode: 'BCDF', token: 't', teamName: 'Quiz Rascals' });

    expect(findLeftSession('bcdf', ' quiz  RASCALS ')).toEqual({ gameCode: 'BCDF', token: 't' });
    expect(findLeftSession('BCDF', 'Brainiacs')).toBeUndefined();
    expect(findLeftSession('GHJK', 'Quiz Rascals')).toBeUndefined();

    clearLeftSession();
    expect(findLeftSession('BCDF', 'Quiz Rascals')).toBeUndefined();
  });
});
