/** The Leaderboard: Teams ranked by Score. See docs/specs/question-loop.md. */

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  /** False while the Team is away. */
  connected: boolean;
  rank: number;
}

/** A fixed locale, so every server orders tied names the same way. */
const byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/**
 * Competition ranking (1, 2, 2, 4): tied Teams share a rank and the next rank
 * skips. Tied Teams are listed alphabetically.
 */
export function rankTeams(teams: readonly Omit<LeaderboardEntry, 'rank'>[]): LeaderboardEntry[] {
  const sorted = [...teams].sort((a, b) => b.score - a.score || byName.compare(a.name, b.name));
  let rank = 0;
  return sorted.map((team, index) => {
    if (index === 0 || team.score !== sorted[index - 1]?.score) rank = index + 1;
    return { ...team, rank };
  });
}
