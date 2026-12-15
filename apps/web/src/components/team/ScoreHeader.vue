<script setup lang="ts">
import { computed } from 'vue';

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
</script>

<template>
  <header
    class="flex items-center gap-4 rounded-2xl bg-surface px-4 py-3"
    aria-label="Your team"
    data-testid="score-header"
  >
    <span class="min-w-0 flex-1 truncate font-bold" data-testid="team-name">{{ name }}</span>
    <span class="text-right">
      <span class="block text-xs font-semibold text-fg-muted uppercase">Place</span>
      <span class="font-mono text-lg font-bold">{{ place }}</span>
    </span>
    <span class="text-right">
      <span class="block text-xs font-semibold text-fg-muted uppercase">Score</span>
      <span class="font-mono text-lg font-bold tabular-nums" data-testid="score">{{ score }}</span>
    </span>
  </header>
</template>
