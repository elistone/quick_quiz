import type { LeaderboardEntry } from '@quick-quiz/game';
import { shallowRef, watch, type ShallowRef } from 'vue';

/**
 * Scores when the Leaderboard was last up, by Team id, so the next one can show who moved.
 * Empty before the first, when every Team had 0.
 */
export function useScoresBefore(
  /** The Leaderboard while it's up. */
  leaderboard: () => readonly LeaderboardEntry[] | undefined,
): Readonly<ShallowRef<Readonly<Record<string, number>>>> {
  const scores = shallowRef<Readonly<Record<string, number>>>({});
  watch(leaderboard, (now, before) => {
    if (!now && before) {
      scores.value = Object.fromEntries(before.map(({ id, score }) => [id, score]));
    }
  });
  return scores;
}
