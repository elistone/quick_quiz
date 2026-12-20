<script setup lang="ts">
import { X } from '@lucide/vue';
import {
  DialogClose,
  DialogContent,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui';

/**
 * Slides in from the right and stays until it's closed. The screen behind it keeps
 * working, so what's changed here can be watched there.
 */
const open = defineModel<boolean>('open', { default: false });
const { title } = defineProps<{ title: string }>();
</script>

<template>
  <DialogRoot v-model:open="open" :modal="false">
    <DialogTrigger as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogContent class="drawer" :aria-describedby="undefined" @interact-outside.prevent>
        <div
          class="sticky top-0 z-10 flex items-center justify-between border-b-2 border-border bg-surface py-2 pr-3 pl-5"
        >
          <DialogTitle class="text-2xl font-display font-extrabold">{{ title }}</DialogTitle>
          <DialogClose
            :aria-label="`Close ${title.toLowerCase()}`"
            class="flex size-11 items-center justify-center rounded-xl hover:bg-surface-sunken active:scale-95"
          >
            <X class="size-6" aria-hidden="true" />
          </DialogClose>
        </div>
        <slot />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
