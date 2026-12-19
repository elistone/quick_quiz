<script setup lang="ts">
import { Volume2, VolumeX } from '@lucide/vue';
import { muted, play } from '@/lib/sounds.ts';

function toggle() {
  muted.value = !muted.value;
  play('join'); // Silent if that muted it.
}
</script>

<template>
  <button
    type="button"
    class="flex size-11 shrink-0 items-center justify-center rounded-xl text-stage-fg focus-visible:outline-highlight active:scale-95"
    aria-label="Sound"
    :aria-pressed="!muted"
    :title="muted ? 'Sound is off' : 'Sound is on'"
    @click="toggle"
  >
    <component :is="muted ? VolumeX : Volume2" class="size-6" aria-hidden="true" />
  </button>
</template>
