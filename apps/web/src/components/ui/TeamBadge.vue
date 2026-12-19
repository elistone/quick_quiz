<script setup lang="ts">
import { computed, inject } from 'vue';
import { teamHue, teamInitials, teamOrderKey } from '@/lib/hues.ts';

const { name, size = 'md' } = defineProps<{ name: string; size?: 'md' | 'lg' }>();

const order = inject(teamOrderKey, undefined);
const hue = computed(() => teamHue(name, order?.value));
const initials = computed(() => teamInitials(name));
</script>

<template>
  <!-- Decorative: the Team's name is always beside it. -->
  <span
    class="inline-flex shrink-0 items-center justify-center font-extrabold text-on-hue select-none"
    :class="[hue, size === 'lg' ? 'size-16 rounded-2xl text-2xl' : 'size-10 rounded-xl text-sm']"
    aria-hidden="true"
    >{{ initials }}</span
  >
</template>
