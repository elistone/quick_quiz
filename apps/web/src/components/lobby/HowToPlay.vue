<script setup lang="ts">
import { Lock, Pointer, Zap } from '@lucide/vue';

const steps = [
  {
    icon: Pointer,
    title: 'Answer here',
    text: 'When a question opens, this phone is your buzzer.',
  },
  { icon: Lock, title: 'One shot', text: 'Your first answer is final, so make it count.' },
  { icon: Zap, title: 'Be quick', text: 'The fastest correct team can win bonus points.' },
];
</script>

<template>
  <section aria-labelledby="how-to-play-heading">
    <h2 id="how-to-play-heading" class="sr-only">How to play</h2>
    <!-- Swipe sideways; the next card peeks in to show there is more. -->
    <ol
      class="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
      tabindex="0"
      aria-labelledby="how-to-play-heading"
    >
      <li
        v-for="step in steps"
        :key="step.title"
        class="flex w-[80%] shrink-0 snap-start items-center gap-4 rounded-3xl bg-surface p-4"
      >
        <span
          class="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-highlight text-on-highlight"
        >
          <component :is="step.icon" class="size-7" aria-hidden="true" />
        </span>
        <span>
          <span class="block text-lg font-display font-extrabold">{{ step.title }}</span>
          <span class="block leading-snug text-fg-muted">{{ step.text }}</span>
        </span>
      </li>
    </ol>
  </section>
</template>
