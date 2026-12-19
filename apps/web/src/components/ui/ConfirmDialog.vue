<script setup lang="ts">
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
  AlertDialogTrigger,
} from 'reka-ui';
import BaseButton from './BaseButton.vue';

const {
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
} = defineProps<{
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
}>();

const emit = defineEmits<{ confirm: [] }>();
</script>

<template>
  <AlertDialogRoot>
    <AlertDialogTrigger as-child>
      <slot name="trigger" />
    </AlertDialogTrigger>
    <AlertDialogPortal>
      <AlertDialogOverlay class="fixed inset-0 bg-black/60" />
      <AlertDialogContent
        class="fixed top-1/2 left-1/2 flex w-[min(28rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 rounded-3xl bg-surface p-6 text-fg shadow-xl"
      >
        <AlertDialogTitle class="text-2xl font-extrabold tracking-tight">{{
          title
        }}</AlertDialogTitle>
        <AlertDialogDescription class="text-fg-muted">{{ description }}</AlertDialogDescription>
        <div class="flex justify-end gap-3">
          <AlertDialogCancel as-child>
            <BaseButton variant="secondary">{{ cancelLabel }}</BaseButton>
          </AlertDialogCancel>
          <AlertDialogAction as-child>
            <BaseButton variant="danger" @click="emit('confirm')">{{ confirmLabel }}</BaseButton>
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>
