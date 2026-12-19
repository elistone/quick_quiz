<script setup lang="ts">
import type { LeaderboardEntry } from '@quick-quiz/game';
import { useId } from 'vue';
import TeamBadge from '../ui/TeamBadge.vue';
import RankChip from './RankChip.vue';

/** Rows rise one after another from the bottom, so first place lands last. Never longer than this. */
const REVEAL_MS = 900;

const {
  entries,
  highlightTeamId,
  heading = 'Leaderboard',
  headingHidden,
} = defineProps<{
  /** Already ranked: 1, 2, 2, 4, ties alphabetical. */
  entries: LeaderboardEntry[];
  /** The viewer's own Team, shown as "you". */
  highlightTeamId?: string | undefined;
  heading?: string;
  /** For screen readers only, when the page already shows the same title. */
  headingHidden?: boolean;
}>();

const headingId = useId();

function riseDelay(index: number): string {
  const fromBottom = entries.length - 1 - index;
  return `${String(Math.round((fromBottom / Math.max(1, entries.length)) * REVEAL_MS))}ms`;
}
</script>

<template>
  <section class="flex flex-col gap-3" :aria-labelledby="headingId">
    <h2 :id="headingId" :class="headingHidden ? 'sr-only' : 'text-2xl font-black tracking-tight'">
      {{ heading }}
    </h2>
    <p
      v-if="entries.length === 0"
      class="rounded-2xl border border-dashed border-border p-6 text-center text-fg-muted"
    >
      No teams yet.
    </p>
    <!-- Rows are flex boxes so each paints as one piece; the roles keep it a table for screen readers. -->
    <table v-else role="table" class="block text-lg">
      <thead role="rowgroup" class="block text-left text-sm text-fg-muted">
        <tr role="row" class="flex items-center pb-2">
          <th role="columnheader" scope="col" class="w-14 px-3 font-semibold">Rank</th>
          <th role="columnheader" scope="col" class="flex-1 px-2 font-semibold">Team</th>
          <th role="columnheader" scope="col" class="w-20 pr-5 text-right font-semibold">Score</th>
        </tr>
      </thead>
      <tbody role="rowgroup" class="flex flex-col gap-2">
        <tr
          v-for="(entry, index) in entries"
          :key="entry.id"
          :aria-current="entry.id === highlightTeamId ? 'true' : undefined"
          role="row"
          class="flex animate-rise items-center rounded-2xl"
          :class="entry.id === highlightTeamId ? 'bg-accent text-accent-fg' : 'bg-surface'"
          :style="{ animationDelay: riseDelay(index) }"
        >
          <td role="cell" class="w-14 shrink-0 py-2.5 pl-3">
            <RankChip :rank="entry.rank" :own="entry.id === highlightTeamId" />
          </td>
          <td role="cell" class="min-w-0 flex-1 px-2 py-2.5">
            <span class="flex items-center gap-3">
              <TeamBadge :name="entry.name" />
              <span class="min-w-0 wrap-anywhere">
                <span class="font-bold">{{ entry.name }}</span>
                <span v-if="entry.id === highlightTeamId" class="ml-2 text-sm">(you)</span>
                <span v-if="!entry.connected" class="ml-2 text-sm">away</span>
              </span>
            </span>
          </td>
          <td
            role="cell"
            class="w-20 shrink-0 py-2.5 pr-5 text-right text-2xl font-black tabular-nums"
          >
            {{ entry.score }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
