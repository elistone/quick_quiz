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
const ticking = computed(() => nearlyOut.value && msLeft > 0);
</script>

<!-- For the Host Screen, read from across the room. Phones use CountdownRing. -->
<template>
  <div class="flex items-center gap-3">
    <div
      class="h-6 flex-1 overflow-hidden rounded-full bg-surface-sunken"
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
      class="flex h-20 min-w-28 shrink-0 items-center justify-center rounded-2xl px-3 text-5xl font-display font-black tabular-nums"
      :class="[
        nearlyOut ? 'bg-danger text-danger-fg' : 'bg-highlight text-on-highlight',
        ticking ? 'animate-tick' : '',
      ]"
      aria-hidden="true"
      >{{ secondsLeft }}</span
    >
  </div>
</template>
