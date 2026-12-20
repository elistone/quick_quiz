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
} from 'reka-ui';
import { muted, soundOn } from '@/lib/sounds.ts';
import BaseButton from '../ui/BaseButton.vue';
import SwitchRow from '../ui/SwitchRow.vue';

const emit = defineEmits<{ leave: [] }>();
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
        <SwitchRow v-model="soundOn" label="Sound" :icon="muted ? VolumeX : Volume2" />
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
