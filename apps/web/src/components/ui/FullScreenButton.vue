<script setup lang="ts">
import { Maximize, Minimize } from '@lucide/vue';
import { onMounted, onUnmounted, ref } from 'vue';

/** Not offered where the browser can't do it, such as on iPhones. */
const supported = document.fullscreenEnabled;
const full = ref(false);
const sync = () => {
  full.value = document.fullscreenElement !== null;
};

onMounted(() => {
  sync();
  document.addEventListener('fullscreenchange', sync);
});
onUnmounted(() => {
  document.removeEventListener('fullscreenchange', sync);
});

async function toggle() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    // The browser refused; nothing changes.
  }
}
</script>

<template>
  <button
    v-if="supported"
    type="button"
    class="flex size-11 shrink-0 items-center justify-center rounded-xl text-stage-fg focus-visible:outline-highlight active:scale-95"
    :aria-label="full ? 'Leave full screen' : 'Full screen'"
    :title="full ? 'Leave full screen' : 'Full screen'"
    @click="toggle"
  >
    <component :is="full ? Minimize : Maximize" class="size-6" aria-hidden="true" />
  </button>
</template>
