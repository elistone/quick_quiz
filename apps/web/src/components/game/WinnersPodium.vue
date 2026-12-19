<script setup lang="ts">
import { Crown } from '@lucide/vue';
import type { LeaderboardEntry } from '@quick-quiz/game';
import { computed } from 'vue';
import TeamBadge from '../ui/TeamBadge.vue';

const { entries } = defineProps<{
  /** Already ranked. */
  entries: LeaderboardEntry[];
}>();

const steps: Record<number, { height: string; fill: string }> = {
  1: { height: 'h-36', fill: 'bg-highlight' },
  2: { height: 'h-24', fill: 'bg-silver' },
  3: { height: 'h-16', fill: 'bg-bronze' },
};

/** Second, first, third, as on a real podium. Tied Teams stand on steps of the same height. */
const places = computed(() => {
  const [first, second, third] = entries;
  return [second, first, third].flatMap((entry) => {
    const step = entry && steps[entry.rank];
    return entry && step ? [{ entry, ...step, delay: (3 - entry.rank) * 400 }] : [];
  });
});
</script>

<template>
  <!-- Decorative: the Leaderboard below says the same in a table. -->
  <div
    v-if="places.length > 0"
    class="flex items-end justify-center gap-2 overflow-hidden rounded-3xl bg-stage px-3 pt-6 text-stage-fg sm:gap-4"
    aria-hidden="true"
  >
    <div
      v-for="{ entry, height, fill, delay } in places"
      :key="entry.id"
      class="flex w-full max-w-48 min-w-0 animate-podium flex-col items-center gap-2"
      :style="{ animationDelay: `${String(delay)}ms` }"
    >
      <Crown
        v-if="entry.rank === 1"
        class="size-9 animate-crown fill-highlight text-highlight"
        style="animation-delay: 1500ms"
      />
      <TeamBadge :name="entry.name" size="lg" />
      <p class="line-clamp-2 w-full text-center text-sm font-bold break-words sm:text-lg">
        {{ entry.name }}
      </p>
      <div
        class="flex w-full flex-col items-center rounded-t-2xl pt-2 text-on-highlight"
        :class="[height, fill]"
      >
        <span class="text-3xl leading-none font-display font-black tabular-nums">{{
          entry.score
        }}</span>
      </div>
    </div>
  </div>
</template>
