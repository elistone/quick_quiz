<script setup lang="ts">
import { Lock, Pointer, Zap } from '@lucide/vue';

const steps = [
  { icon: Pointer, text: 'When a question opens, answer right here on this phone.' },
  { icon: Lock, text: 'Your first answer is final, so make it count.' },
  { icon: Zap, text: 'The fastest correct team can win bonus points.' },
];
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="how-to-play-heading">
    <h2 id="how-to-play-heading" class="text-lg font-extrabold">How to play</h2>
    <ol class="flex flex-col gap-3 rounded-3xl bg-surface p-4">
      <li v-for="step in steps" :key="step.text" class="flex items-center gap-3">
        <span
          class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-highlight text-on-highlight"
        >
          <component :is="step.icon" class="size-5" aria-hidden="true" />
        </span>
        {{ step.text }}
      </li>
    </ol>
  </section>
</template>
