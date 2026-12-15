<script setup lang="ts">
import { computed } from 'vue';

const { msLeft, totalMs } = defineProps<{
  msLeft: number;
  /** The Question's whole timer. */
  totalMs: number;
}>();

const secondsLeft = computed(() => Math.ceil(msLeft / 1000));
const percent = computed(() =>
  totalMs > 0 ? Math.min(100, Math.max(0, (msLeft / totalMs) * 100)) : 0,
);
const nearlyOut = computed(() => secondsLeft.value <= 5);
</script>

<template>
  <div class="flex items-center gap-3">
    <div
      class="h-3 flex-1 overflow-hidden rounded-full bg-surface-sunken"
      role="progressbar"
      aria-label="Time left"
      :aria-valuemin="0"
      :aria-valuemax="Math.ceil(totalMs / 1000)"
      :aria-valuenow="secondsLeft"
      :aria-valuetext="`${String(secondsLeft)} seconds left`"
    >
      <div
        class="h-full rounded-full transition-[width] duration-200 ease-linear motion-reduce:transition-none"
        :class="nearlyOut ? 'bg-danger' : 'bg-accent'"
        :style="{ width: `${String(percent)}%` }"
      />
    </div>
    <span
      class="w-14 text-right font-mono text-2xl font-bold tabular-nums"
      :class="nearlyOut ? 'text-danger' : 'text-fg'"
      aria-hidden="true"
      >{{ secondsLeft }}s</span
    >
  </div>
</template>
