<script setup lang="ts">
const { pose = 0 } = defineProps<{
  /** Where the tiles sit. They drift to a new pose when the scene changes, then rest. */
  pose?: 0 | 1 | 2 | undefined;
}>();

const tiles = [
  {
    base: '-top-16 -right-20 size-64 rounded-[4rem] bg-on-hue/5',
    poses: ['rotate-20', '-translate-x-40 translate-y-24 rotate-75', 'translate-y-64 -rotate-30'],
  },
  {
    base: 'top-[38%] -left-28 size-56 rounded-[3.5rem] bg-on-hue/4',
    poses: ['-rotate-12', 'translate-y-40 rotate-40', 'translate-x-24 -translate-y-48 -rotate-60'],
  },
  {
    base: '-right-16 -bottom-24 size-72 rounded-[4.5rem] bg-on-hue/4',
    poses: ['-rotate-15', '-translate-y-40 rotate-30', '-translate-x-36 -translate-y-10 rotate-70'],
  },
];
</script>

<template>
  <!-- Giant answer tiles, barely there, behind every Team screen. Decorative. -->
  <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <span
      v-for="tile in tiles"
      :key="tile.base"
      class="absolute duration-1000 ease-out motion-safe:transition-[translate,rotate]"
      :class="[tile.base, tile.poses[pose]]"
    />
  </div>
</template>
