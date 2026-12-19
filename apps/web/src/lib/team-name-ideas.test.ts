import { isValidTeamName } from '@quick-quiz/game';
import { describe, expect, it } from 'vitest';
import { FIRST, SECOND, teamNameIdea } from './team-name-ideas.ts';

describe('Team name ideas', () => {
  it('are all valid Team names', () => {
    for (const first of FIRST) {
      for (const second of SECOND) expect(isValidTeamName(`${first} ${second}`)).toBe(true);
    }
  });

  it('never suggest the name already showing', () => {
    expect(teamNameIdea('', () => 0)).toBe('Quiz Badgers');
    expect(teamNameIdea('Quiz Badgers', () => 0)).toBe('Quiz Otters');
  });
});
