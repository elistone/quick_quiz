<script setup lang="ts">
import { optionHue } from '@/lib/hues.ts';

const { gameCode, joinUrl, compact } = defineProps<{
  gameCode: string;
  /** Full link Teams can open to join with the code pre-filled. */
  joinUrl: string;
  /** Smaller, for beside a Question: Teams can join at any time. */
  compact?: boolean;
}>();
</script>

<template>
  <section
    data-part="code"
    class="flex flex-col items-center rounded-3xl bg-stage text-center text-stage-fg"
    :class="compact ? 'gap-2 p-4' : '@container gap-5 px-4 py-8'"
    aria-labelledby="game-code-heading"
  >
    <h2 id="game-code-heading" class="font-bold" :class="compact ? 'text-sm' : 'text-xl'">
      Join with Game Code
    </h2>
    <p
      class="flex font-display font-black"
      :class="
        compact
          ? 'gap-1.5 text-3xl'
          : 'gap-2 text-5xl @sm:gap-3 @sm:text-6xl @xl:gap-4 @xl:text-8xl'
      "
      :aria-label="gameCode.split('').join(' ')"
      data-testid="game-code"
    >
      <span
        v-for="(letter, index) in gameCode"
        :key="index"
        class="flex animate-pop items-center justify-center text-on-hue shadow-[inset_0_-0.3rem_0_rgb(10_10_50/0.25)]"
        :class="[
          optionHue(index),
          compact
            ? 'size-12 rounded-xl'
            : 'size-18 rounded-2xl @sm:size-22 @xl:size-32 @xl:rounded-3xl',
        ]"
        :style="{ animationDelay: `${String(index * 90)}ms` }"
        >{{ letter }}</span
      >
    </p>
    <p :class="compact ? 'text-sm' : 'text-lg'">
      or go to <span class="font-bold break-all text-highlight select-text">{{ joinUrl }}</span>
    </p>
  </section>
</template>
