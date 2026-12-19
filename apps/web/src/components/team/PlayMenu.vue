<script setup lang="ts">
import { EllipsisVertical, LogOut, Volume2, VolumeX } from '@lucide/vue';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  SwitchRoot,
  SwitchThumb,
} from 'reka-ui';
import { computed } from 'vue';
import { muted, play } from '@/lib/sounds.ts';
import BaseButton from '../ui/BaseButton.vue';

const emit = defineEmits<{ leave: [] }>();

const soundOn = computed({
  get: () => !muted.value,
  set: (on) => {
    muted.value = !on;
    play('join'); // Silent if that muted it.
  },
});
</script>

<template>
  <DialogRoot>
    <DialogTrigger
      aria-label="Menu"
      class="flex size-11 shrink-0 items-center justify-center rounded-xl text-stage-fg focus-visible:outline-highlight active:scale-95"
    >
      <EllipsisVertical class="size-6" aria-hidden="true" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="scrim" />
      <DialogContent class="sheet">
        <DialogTitle class="text-2xl font-display font-extrabold">Menu</DialogTitle>
        <label class="flex min-h-14 items-center gap-3 text-lg font-bold">
          <component :is="muted ? VolumeX : Volume2" class="size-6" aria-hidden="true" />
          <span class="flex-1">Sound</span>
          <SwitchRoot
            v-model="soundOn"
            aria-label="Sound"
            class="h-8 w-14 rounded-full border-2 border-border-strong p-0.5 data-[state=checked]:border-accent data-[state=checked]:bg-accent"
          >
            <SwitchThumb
              class="block size-6 rounded-full bg-border-strong transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-accent-fg"
            />
          </SwitchRoot>
        </label>
        <div class="flex flex-col gap-3 border-t-2 border-border pt-4">
          <DialogDescription class="text-fg-muted">
            If you leave, your team keeps its name and score. To come back, join from this phone
            with the same team name.
          </DialogDescription>
          <DialogClose as-child>
            <BaseButton variant="danger" size="lg" block @click="emit('leave')">
              <LogOut class="size-5" aria-hidden="true" />Leave game
            </BaseButton>
          </DialogClose>
          <DialogClose as-child>
            <BaseButton variant="ghost" size="lg" block>Keep playing</BaseButton>
          </DialogClose>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
