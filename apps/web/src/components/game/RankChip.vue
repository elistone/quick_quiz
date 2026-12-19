<script setup lang="ts">
import { computed } from 'vue';

const { rank, own } = defineProps<{
  rank: number;
  /** On the viewer's own highlighted row, where gold wouldn't show. */
  own?: boolean;
}>();

const tone = computed(() =>
  own
    ? 'bg-accent-fg text-accent'
    : ({
        1: 'bg-highlight text-on-highlight',
        2: 'bg-silver text-on-highlight',
        3: 'bg-bronze text-on-highlight',
      }[rank] ?? 'bg-surface-sunken text-fg'),
);
</script>

<template>
  <span
    class="inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-base font-display font-black tabular-nums"
    :class="tone"
    >{{ rank }}</span
  >
</template>
