import { describe, expect, it } from 'vitest';
import { rankTeams } from './leaderboard.ts';

const team = (id: string, name: string, score: number, connected = true) => ({
  id,
  name,
  score,
  connected,
});

describe('rankTeams', () => {
  it('ranks by Score, highest first', () => {
    const ranked = rankTeams([team('a', 'Ants', 2), team('b', 'Bees', 9), team('c', 'Cats', 5)]);
    expect(ranked.map((t) => [t.name, t.rank])).toEqual([
      ['Bees', 1],
      ['Cats', 2],
      ['Ants', 3],
    ]);
  });

  it('uses competition ranking for ties: 1, 2, 2, 4', () => {
    const ranked = rankTeams([
      team('a', 'Ants', 5),
      team('b', 'Bees', 9),
      team('c', 'Cats', 5),
      team('d', 'Dogs', 1),
    ]);
    expect(ranked.map((t) => t.rank)).toEqual([1, 2, 2, 4]);
  });

  it('lists tied Teams alphabetically, ignoring case', () => {
    const ranked = rankTeams([team('z', 'zebras', 3), team('a', 'Apes', 3), team('m', 'Moles', 3)]);
    expect(ranked.map((t) => t.name)).toEqual(['Apes', 'Moles', 'zebras']);
    expect(ranked.every((t) => t.rank === 1)).toBe(true);
  });

  it('keeps Teams that are away, and negative Scores', () => {
    const ranked = rankTeams([team('a', 'Ants', -3, false), team('b', 'Bees', 0)]);
    expect(ranked).toEqual([
      { id: 'b', name: 'Bees', score: 0, connected: true, rank: 1 },
      { id: 'a', name: 'Ants', score: -3, connected: false, rank: 2 },
    ]);
  });
});
