<script setup lang="ts">
import { optionHue } from '@/lib/hues.ts';

const { small } = defineProps<{
  /** Plain little tiles, for beside text or inside a button. */
  small?: boolean;
}>();
</script>

<template>
  <!-- Answer tiles bouncing in a wave. Decorative: always put words beside it. -->
  <span class="inline-flex" :class="small ? 'gap-1' : 'gap-3'" aria-hidden="true">
    <span
      v-for="(letter, index) in small ? ['', '', ''] : ['A', 'B', 'C', 'D']"
      :key="index"
      class="animate-wave flex items-center justify-center font-display font-black"
      :class="
        small
          ? 'size-2.5 rounded-sm bg-current'
          : [optionHue(index), 'chunky size-14 rounded-2xl text-3xl text-on-hue']
      "
      :style="{ animationDelay: `${String(index * 120)}ms` }"
      >{{ letter }}</span
    >
  </span>
</template>
