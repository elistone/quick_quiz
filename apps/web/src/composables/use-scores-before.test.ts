import type { LeaderboardEntry } from '@quick-quiz/game';
import { describe, expect, it } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { useScoresBefore } from './use-scores-before.ts';

const board = (score: number): LeaderboardEntry[] => [
  { id: 'a', name: 'Ants', score, rank: 1, connected: true },
];

describe('useScoresBefore', () => {
  it('keeps the Scores from when the Leaderboard came down, not while it is up', async () => {
    const leaderboard = ref<LeaderboardEntry[]>();
    const scores = effectScope().run(() => useScoresBefore(() => leaderboard.value));
    const change = async (next: LeaderboardEntry[] | undefined) => {
      leaderboard.value = next;
      await nextTick();
    };

    await change(board(3));
    expect(scores?.value).toEqual({});
    await change(board(5));
    await change(undefined);
    expect(scores?.value).toEqual({ a: 5 });
    await change(board(9));
    expect(scores?.value).toEqual({ a: 5 });
  });
});
