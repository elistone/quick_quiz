<script setup lang="ts">
import { Music } from '@lucide/vue';
import { muted, musicOn } from '@/lib/sounds.ts';
</script>

<template>
  <button
    type="button"
    class="relative flex size-11 shrink-0 items-center justify-center rounded-xl text-stage-fg focus-visible:outline-highlight active:scale-95 disabled:opacity-50"
    aria-label="Thinking music"
    :aria-pressed="musicOn"
    :disabled="muted"
    :title="musicOn ? 'Thinking music is on' : 'Thinking music is off'"
    @click="musicOn = !musicOn"
  >
    <Music class="size-6" aria-hidden="true" />
    <!-- Struck through when off, like the Sound button beside it. -->
    <span
      v-if="!musicOn"
      class="absolute h-0.5 w-8 -rotate-45 rounded-full bg-current"
      aria-hidden="true"
    />
  </button>
</template>
