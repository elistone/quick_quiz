<script setup lang="ts">
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import PageShell from '@/components/ui/PageShell.vue';
import { optionHue } from '@/lib/hues.ts';

/** A scatter of answer tiles. Decorative. */
const tiles = [
  { letter: 'A', tilt: '-rotate-8' },
  { letter: 'B', tilt: 'rotate-5 translate-y-3' },
  { letter: 'C', tilt: 'rotate-8 -translate-y-1' },
  { letter: 'D', tilt: '-rotate-4 translate-y-2' },
];
</script>

<template>
  <PageShell width="wide">
    <div class="my-auto grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div
        class="mx-auto grid grid-cols-4 gap-3 sm:gap-5 lg:order-last lg:grid-cols-2"
        aria-hidden="true"
      >
        <span v-for="(tile, index) in tiles" :key="tile.letter" :class="tile.tilt" class="block">
          <span
            class="flex size-18 animate-pop items-center justify-center rounded-2xl text-4xl font-black text-on-hue shadow-[inset_0_-0.4rem_0_rgb(10_10_50/0.25)] sm:size-28 sm:rounded-3xl sm:text-6xl lg:size-48 lg:text-8xl"
            :class="optionHue(index)"
            :style="{ animationDelay: `${String(index * 90)}ms` }"
            >{{ tile.letter }}</span
          >
        </span>
      </div>
      <div class="mx-auto flex w-full max-w-md flex-col gap-8 lg:max-w-none">
        <div class="flex flex-col gap-4 text-center lg:text-left">
          <h1 class="text-6xl leading-[0.9] font-black tracking-tighter lg:text-8xl">Quick Quiz</h1>
          <p class="text-xl text-fg-muted lg:text-2xl">
            Run a live quiz. Teams join from their phones with a Game Code.
          </p>
        </div>
        <div class="flex flex-col gap-3 lg:max-w-md">
          <BaseButton as-child size="xl" block>
            <RouterLink to="/join">Join a game</RouterLink>
          </BaseButton>
          <BaseButton as-child variant="secondary" size="lg" block>
            <RouterLink to="/host">Host a game</RouterLink>
          </BaseButton>
        </div>
      </div>
    </div>
  </PageShell>
</template>
