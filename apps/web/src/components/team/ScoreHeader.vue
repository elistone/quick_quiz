<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useCountUp } from '@/composables/use-count-up.ts';
import TeamBadge from '../ui/TeamBadge.vue';

const { name, score, rank } = defineProps<{ name: string; score: number; rank: number }>();

const suffixes: Record<Intl.LDMLPluralRule, string> = {
  zero: 'th',
  one: 'st',
  two: 'nd',
  few: 'rd',
  many: 'th',
  other: 'th',
};
const ordinals = new Intl.PluralRules('en', { type: 'ordinal' });
const place = computed(() => `${String(rank)}${suffixes[ordinals.select(rank)]}`);

const shownScore = useCountUp(() => score);

/** Points just won or lost, shown for a moment. The reveal says them in words. */
const gain = ref(0);
watch(
  () => score,
  (now, before) => {
    gain.value = now - before;
  },
);
</script>

<template>
  <div
    role="group"
    class="flex items-center gap-3 min-w-0 flex-1 text-stage-fg"
    aria-label="Your team"
    data-testid="score-header"
  >
    <TeamBadge :name="name" />
    <span class="min-w-0 flex-1 leading-tight font-bold wrap-anywhere" data-testid="team-name">{{
      name
    }}</span>
    <span class="text-right">
      <span class="block text-xs font-semibold">Place</span>
      <span class="text-xl font-display font-black">{{ place }}</span>
    </span>
    <span class="relative text-right">
      <span class="block text-xs font-semibold">Score</span>
      <span
        :key="score"
        class="block animate-pop text-xl font-display font-black text-highlight tabular-nums"
        data-testid="score"
        >{{ shownScore }}</span
      >
      <span
        v-if="gain !== 0"
        :key="score"
        class="pointer-events-none absolute top-full right-0 animate-gain rounded-full bg-highlight px-3 py-1 text-xl font-display font-black text-on-highlight motion-reduce:hidden"
        aria-hidden="true"
        @animationend="gain = 0"
        >{{ gain > 0 ? `+${String(gain)}` : `−${String(-gain)}` }}</span
      >
    </span>
  </div>
</template>
