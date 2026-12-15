<script setup lang="ts">
import type { LeaderboardEntry } from '@quick-quiz/game';
import { useId } from 'vue';

const {
  entries,
  highlightTeamId,
  heading = 'Leaderboard',
} = defineProps<{
  /** Already ranked: 1, 2, 2, 4, ties alphabetical. */
  entries: LeaderboardEntry[];
  /** The viewer's own Team, shown as "you". */
  highlightTeamId?: string | undefined;
  heading?: string;
}>();

const headingId = useId();
</script>

<template>
  <section class="flex flex-col gap-3" :aria-labelledby="headingId">
    <h2 :id="headingId" class="text-2xl font-extrabold tracking-tight">{{ heading }}</h2>
    <p
      v-if="entries.length === 0"
      class="rounded-2xl border border-dashed border-border p-6 text-center text-fg-muted"
    >
      No teams yet.
    </p>
    <table v-else class="w-full border-separate border-spacing-y-2 text-lg">
      <thead class="text-left text-sm text-fg-muted">
        <tr>
          <th scope="col" class="w-16 px-4 font-semibold">Rank</th>
          <th scope="col" class="px-4 font-semibold">Team</th>
          <th scope="col" class="w-24 px-4 text-right font-semibold">Score</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="entry in entries"
          :key="entry.id"
          :aria-current="entry.id === highlightTeamId ? 'true' : undefined"
          :class="entry.id === highlightTeamId ? 'bg-accent text-accent-fg' : 'bg-surface'"
        >
          <td class="rounded-l-2xl px-4 py-3 font-mono font-bold tabular-nums">
            {{ entry.rank }}
          </td>
          <td class="px-4 py-3">
            <span class="font-semibold break-words">{{ entry.name }}</span>
            <span v-if="entry.id === highlightTeamId" class="ml-2 text-sm">(you)</span>
            <span v-if="!entry.connected" class="ml-2 text-sm opacity-80">away</span>
          </td>
          <td class="rounded-r-2xl px-4 py-3 text-right font-mono font-bold tabular-nums">
            {{ entry.score }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
