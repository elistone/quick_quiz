<script setup lang="ts">
import { ChevronLeft } from '@lucide/vue';
import { RouterLink } from 'vue-router';
import StageBackdrop from './StageBackdrop.vue';

const {
  width = 'narrow',
  title,
  back,
  stage,
  pose,
  bare,
  still,
} = defineProps<{
  /** `narrow` for phone-first Team screens, `wide` and `full` for the Host Screen. */
  width?: 'narrow' | 'wide' | 'full';
  /** The screen's name, shown in the app bar as its heading. */
  title?: string | undefined;
  /**
   * Show a Back button: to the start screen, or running this instead. Leave it out
   * during a Game, so nobody quits by accident.
   */
  back?: boolean | (() => void);
  /** The stage behind everything, under a see-through app bar: Team screens. */
  stage?: boolean;
  /** Which way the stage's backdrop sits; it drifts when this changes. */
  pose?: 0 | 1 | 2;
  /** No app bar: the start screen. */
  bare?: boolean;
  /** The content stays put between screens; a part inside it, marked `content`, moves instead. */
  still?: boolean;
}>();
</script>

<template>
  <!-- An app screen: the bar and any side pane stay put, only the content scrolls. -->
  <div
    class="relative isolate flex h-dvh flex-col overflow-hidden text-fg"
    :class="stage ? 'bg-linear-to-b from-stage to-bg' : 'bg-bg'"
  >
    <StageBackdrop v-if="stage" :pose="pose" />
    <header
      v-if="!bare"
      data-part="bar"
      class="relative shrink-0 pt-[env(safe-area-inset-top)] text-stage-fg"
      :class="stage ? '' : 'bg-stage'"
    >
      <div
        class="flex min-h-16 items-center gap-3 px-3"
        :class="width === 'narrow' ? 'mx-auto max-w-md' : 'lg:px-6'"
      >
        <button
          v-if="typeof back === 'function'"
          type="button"
          aria-label="Back"
          class="flex size-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-highlight active:scale-95"
          @click="back()"
        >
          <ChevronLeft class="size-7" aria-hidden="true" />
        </button>
        <RouterLink
          v-else-if="back"
          to="/"
          aria-label="Back"
          class="flex size-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-highlight active:scale-95"
        >
          <ChevronLeft class="size-7" aria-hidden="true" />
        </RouterLink>
        <h1 v-if="title" class="min-w-0 truncate px-1 text-2xl font-display font-black">
          {{ title }}
        </h1>
        <slot name="bar" />
      </div>
    </header>
    <div
      :data-part="$slots.aside || still ? undefined : 'content'"
      class="relative min-h-0 flex-1 overflow-y-auto overscroll-contain lg:flex lg:overflow-hidden"
    >
      <!-- Focusable, so a keyboard can scroll it. -->
      <main
        :data-part="$slots.aside && !still ? 'content' : undefined"
        tabindex="0"
        class="relative flex min-h-full min-w-0 flex-col outline-none lg:min-h-0 lg:flex-1 lg:scroll-pb-28 lg:overflow-y-auto"
      >
        <div
          class="mx-auto flex w-full flex-1 flex-col gap-4 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          :class="[
            { narrow: 'max-w-md', wide: 'max-w-6xl lg:px-6 lg:pt-6', full: 'lg:px-6 lg:pt-6' }[
              width
            ],
            bare ? 'pt-[max(1rem,env(safe-area-inset-top))]' : '',
          ]"
        >
          <slot />
        </div>
      </main>
      <aside
        v-if="$slots.aside"
        tabindex="0"
        aria-label="Teams and Game Code"
        class="relative flex flex-col gap-5 border-border p-4 outline-none lg:w-96 lg:shrink-0 lg:overflow-y-auto lg:border-l-2"
      >
        <slot name="aside" />
      </aside>
    </div>
  </div>
</template>
