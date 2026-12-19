<script setup lang="ts">
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import InstallButton from '@/components/ui/InstallButton.vue';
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
  <PageShell bare stage>
    <div class="flex flex-1 flex-col justify-center gap-10">
      <div class="mx-auto grid grid-cols-2 gap-4" aria-hidden="true">
        <span v-for="(tile, index) in tiles" :key="tile.letter" :class="tile.tilt" class="block">
          <span
            class="flex size-[min(8rem,16dvh)] animate-pop items-center justify-center rounded-3xl text-6xl font-display font-black text-on-hue shadow-[inset_0_-0.4rem_0_rgb(10_10_50/0.25)]"
            :class="optionHue(index)"
            :style="{ animationDelay: `${String(index * 90)}ms` }"
            >{{ tile.letter }}</span
          >
        </span>
      </div>
      <div class="flex flex-col gap-3 text-center">
        <h1 class="text-6xl leading-[0.9] font-display font-black">Quick Quiz</h1>
        <p class="text-lg">Grab your team. Grab your phones.</p>
      </div>
    </div>
    <div class="flex flex-col gap-3">
      <BaseButton as-child variant="highlight" size="xl" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
      <BaseButton as-child size="lg" variant="stage" block>
        <RouterLink to="/host">Host a game</RouterLink>
      </BaseButton>
      <InstallButton />
    </div>
  </PageShell>
</template>
