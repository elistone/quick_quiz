<script setup lang="ts">
import { Volume2, VolumeX } from '@lucide/vue';
import { muted } from '@/lib/sounds.ts';
</script>

<template>
  <button
    type="button"
    class="flex size-11 shrink-0 items-center justify-center rounded-xl text-stage-fg focus-visible:outline-highlight active:scale-95"
    aria-label="Sound"
    :aria-pressed="!muted"
    :title="muted ? 'Sound is off' : 'Sound is on'"
    @click="muted = !muted"
  >
    <component :is="muted ? VolumeX : Volume2" class="size-6" aria-hidden="true" />
  </button>
</template>
