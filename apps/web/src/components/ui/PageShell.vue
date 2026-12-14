<script setup lang="ts">
import { RouterLink } from 'vue-router';

const { width = 'narrow' } = defineProps<{
  /** `narrow` for phone-first Team screens, `wide` for the Host Screen. */
  width?: 'narrow' | 'wide';
}>();
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="border-b border-border bg-surface">
      <div
        class="mx-auto flex h-14 items-center px-4"
        :class="width === 'wide' ? 'max-w-6xl' : 'max-w-md'"
      >
        <RouterLink to="/" class="text-lg font-extrabold tracking-tight">Quick Quiz</RouterLink>
      </div>
    </header>
    <main
      class="mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-8"
      :class="width === 'wide' ? 'max-w-6xl' : 'max-w-md'"
    >
      <slot />
    </main>
  </div>
</template>
