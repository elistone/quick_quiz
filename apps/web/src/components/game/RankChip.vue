<script setup lang="ts">
import { computed } from 'vue';

const { rank } = defineProps<{ rank: number }>();

const tone = computed(
  () =>
    ({
      1: 'bg-highlight text-on-highlight',
      2: 'bg-silver text-on-highlight',
      3: 'bg-bronze text-on-highlight',
    })[rank] ?? 'bg-surface-sunken text-fg',
);
</script>

<template>
  <span
    class="inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-base font-black tabular-nums"
    :class="tone"
    >{{ rank }}</span
  >
</template>
