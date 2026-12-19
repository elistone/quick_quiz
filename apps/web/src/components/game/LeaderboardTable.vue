<script setup lang="ts">
import { rankTeams, type LeaderboardEntry } from '@quick-quiz/game';
import { ChevronUp } from '@lucide/vue';
import { computed, onMounted, onUnmounted, ref, useId } from 'vue';
import { reducedMotion } from '@/lib/reduced-motion.ts';
import CountUp from './CountUp.vue';
import TeamBadge from '../ui/TeamBadge.vue';
import RankChip from './RankChip.vue';

/** Rows rise one after another from the bottom, so first place lands last. Never longer than this. */
const REVEAL_MS = 900;
/** When Teams will move, the rows arrive faster, then hold long enough to read. */
const QUICK_REVEAL_MS = 300;
const SHUFFLE_AFTER_MS = 1300;

const {
  entries,
  highlightTeamId,
  heading = 'Leaderboard',
  headingHidden,
  scoresBefore,
} = defineProps<{
  /** Already ranked: 1, 2, 2, 4, ties alphabetical. */
  entries: LeaderboardEntry[];
  /** The viewer's own Team, shown as "you". */
  highlightTeamId?: string | undefined;
  heading?: string;
  /** For screen readers only, when the page already shows the same title. */
  headingHidden?: boolean;
  /**
   * Scores when the Leaderboard was last up, by Team id; a Team not in it had 0. Given
   * these, the old Leaderboard shows first, then Teams move to their new places.
   */
  scoresBefore?: Readonly<Record<string, number>> | undefined;
}>();

/** The Teams start moving. */
const emit = defineEmits<{ shuffle: [] }>();

const headingId = useId();

// What the Leaderboard looked like before, fixed when this one goes up.
const before = rankTeams(
  entries.map((entry) => ({ ...entry, score: scoresBefore?.[entry.id] ?? 0 })),
);
const placeBefore = new Map(before.map((entry, index) => [entry.id, { index, rank: entry.rank }]));
const willShuffle =
  scoresBefore !== undefined &&
  !reducedMotion() &&
  before.some(({ id }, index) => entries[index]?.id !== id);

const shuffled = ref(!willShuffle);
const rows = computed(() => (shuffled.value ? entries : before));

/** Places gained, shown once a Team has moved up past others. */
function climbed(entry: LeaderboardEntry): number {
  if (!willShuffle || !shuffled.value) return 0;
  return Math.max(0, (placeBefore.get(entry.id)?.rank ?? entry.rank) - entry.rank);
}

let timer: ReturnType<typeof setTimeout> | undefined;
onMounted(() => {
  if (!willShuffle) return;
  timer = setTimeout(() => {
    shuffled.value = true;
    emit('shuffle');
  }, SHUFFLE_AFTER_MS);
});
onUnmounted(() => {
  clearTimeout(timer);
});

// Each row keeps its first delay: changing it as the row moves would play its entrance again.
const riseOrder = new Map(
  rows.value.map((entry, index) => [entry.id, rows.value.length - 1 - index]),
);
function riseDelay(entry: LeaderboardEntry): string {
  const share = (riseOrder.get(entry.id) ?? 0) / Math.max(1, riseOrder.size);
  return `${String(Math.round(share * (willShuffle ? QUICK_REVEAL_MS : REVEAL_MS)))}ms`;
}
</script>

<template>
  <section class="flex flex-col gap-3" :aria-labelledby="headingId">
    <h2 :id="headingId" :class="headingHidden ? 'sr-only' : 'text-2xl font-display font-black'">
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
          <th role="columnheader" scope="col" class="w-22 pr-5 text-right font-semibold">Score</th>
        </tr>
      </thead>
      <TransitionGroup tag="tbody" name="shuffle" role="rowgroup" class="flex flex-col gap-2">
        <tr
          v-for="entry in rows"
          :key="entry.id"
          :aria-current="entry.id === highlightTeamId ? 'true' : undefined"
          role="row"
          class="flex animate-rise items-center rounded-2xl"
          :class="[
            entry.id === highlightTeamId ? 'bg-accent text-accent-fg' : 'bg-surface',
            // Teams going up pass in front of those going down.
            climbed(entry) > 0 ? 'relative z-10' : '',
          ]"
          :style="{ animationDelay: riseDelay(entry) }"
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
            class="relative w-22 shrink-0 py-2.5 pr-5 text-right text-2xl font-display font-black tabular-nums"
          >
            <!-- Beside the score and out of the flow, so the row keeps its size. -->
            <span
              v-if="climbed(entry) > 0"
              class="absolute top-1/2 left-0 inline-flex -translate-y-1/2 animate-pop items-center font-sans text-sm font-bold"
            >
              <ChevronUp class="size-4" stroke-width="3" aria-hidden="true" /><span class="sr-only"
                >up </span
              >{{ climbed(entry) }}<span class="sr-only">, </span>
            </span>
            <CountUp :value="entry.score" />
          </td>
        </tr>
      </TransitionGroup>
    </table>
  </section>
</template>
