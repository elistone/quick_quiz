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
  <div
    class="relative flex size-18 shrink-0 items-center justify-center"
    :class="nearlyOut && msLeft > 0 ? 'animate-tick' : ''"
    role="progressbar"
    aria-label="Time left"
    :aria-valuemin="0"
    :aria-valuemax="Math.ceil(totalMs / 1000)"
    :aria-valuenow="secondsLeft"
    :aria-valuetext="`${String(secondsLeft)} seconds left`"
  >
    <svg viewBox="0 0 72 72" class="absolute inset-0 -rotate-90" aria-hidden="true">
      <circle cx="36" cy="36" r="31" fill="none" stroke-width="8" class="stroke-surface-sunken" />
      <circle
        cx="36"
        cy="36"
        r="31"
        fill="none"
        stroke-width="8"
        pathLength="100"
        stroke-dasharray="100"
        :stroke-dashoffset="100 - percent"
        class="transition-[stroke-dashoffset] duration-200 ease-linear motion-reduce:transition-none"
        :class="nearlyOut ? 'stroke-danger' : 'stroke-accent'"
      />
    </svg>
    <span
      class="text-2xl font-display font-black tabular-nums"
      :class="nearlyOut ? 'text-danger' : 'text-fg'"
      aria-hidden="true"
      >{{ secondsLeft }}</span
    >
  </div>
</template>
