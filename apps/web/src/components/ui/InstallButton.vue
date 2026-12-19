<script lang="ts">
import { shallowRef } from 'vue';

/** Chromium's install prompt; not in the DOM types because it isn't a standard. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

// The browser may offer it before any screen is showing, so listen from the start.
const offer = shallowRef<InstallPromptEvent>();
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  offer.value = event as InstallPromptEvent;
});
window.addEventListener('appinstalled', () => {
  offer.value = undefined;
});
</script>

<script setup lang="ts">
import { Share, Smartphone } from '@lucide/vue';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui';
import BaseButton from './BaseButton.vue';

const { browser } = defineProps<{
  /** Overrides detection, for stories. */
  browser?: 'apple';
}>();

// Only Safari on iPhone and iPad has `standalone`: false in a tab, true from the home screen.
const appleTab =
  browser === 'apple' || (navigator as { standalone?: boolean }).standalone === false;

async function install() {
  const event = offer.value;
  offer.value = undefined; // Each offer can be used once.
  await event?.prompt();
}
</script>

<template>
  <BaseButton v-if="offer" variant="ghost" class="text-stage-fg" @click="install">
    <Smartphone class="size-5" aria-hidden="true" />Get the app
  </BaseButton>
  <!-- iPhones have no install prompt, so explain the two taps. -->
  <DialogRoot v-else-if="appleTab">
    <DialogTrigger as-child>
      <BaseButton variant="ghost" class="text-stage-fg">
        <Smartphone class="size-5" aria-hidden="true" />Get the app
      </BaseButton>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 bg-black/60" />
      <DialogContent class="sheet">
        <DialogTitle class="text-2xl font-extrabold tracking-tight">Get the app</DialogTitle>
        <DialogDescription class="text-lg">
          Play full screen, without the browser. Tap
          <Share class="inline size-5" aria-hidden="true" /> Share in Safari, then
          <strong>Add to Home Screen</strong>.
        </DialogDescription>
        <DialogClose as-child><BaseButton size="lg" block>Got it</BaseButton></DialogClose>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
