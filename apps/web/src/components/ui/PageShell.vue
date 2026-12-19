<script setup lang="ts">
import { RouterLink } from 'vue-router';
import BrandMark from './BrandMark.vue';

const { width = 'narrow' } = defineProps<{
  /** `narrow` for phone-first Team screens, `wide` for the Host Screen. */
  width?: 'narrow' | 'wide';
}>();
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="bg-stage text-stage-fg">
      <div
        class="mx-auto flex h-14 items-center px-4"
        :class="width === 'wide' ? 'max-w-7xl' : 'max-w-md'"
      >
        <RouterLink
          to="/"
          class="flex items-center gap-2.5 text-lg font-black tracking-tight focus-visible:outline-highlight"
        >
          <BrandMark class="size-8" />Quick Quiz
        </RouterLink>
      </div>
    </header>
    <main
      class="mx-auto flex w-full flex-1 flex-col gap-5 px-4 py-5"
      :class="width === 'wide' ? 'max-w-7xl lg:py-8' : 'max-w-md'"
    >
      <slot />
    </main>
  </div>
</template>
