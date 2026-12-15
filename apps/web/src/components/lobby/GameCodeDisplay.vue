<script setup lang="ts">
const { gameCode, joinUrl, compact } = defineProps<{
  gameCode: string;
  /** Full link Teams can open to join with the code pre-filled. */
  joinUrl: string;
  /** Smaller, for beside a Question: Teams can join at any time. */
  compact?: boolean;
}>();
</script>

<template>
  <section
    class="flex flex-col items-center rounded-3xl bg-surface text-center shadow-sm"
    :class="compact ? 'gap-1 p-4' : 'gap-3 p-8'"
    aria-labelledby="game-code-heading"
  >
    <h2
      id="game-code-heading"
      class="font-semibold text-fg-muted"
      :class="compact ? 'text-sm' : 'text-lg'"
    >
      Join with Game Code
    </h2>
    <p
      class="font-mono font-extrabold text-fg"
      :class="compact ? 'text-4xl tracking-[0.2em]' : 'text-7xl tracking-[0.25em] sm:text-8xl'"
      :aria-label="gameCode.split('').join(' ')"
      data-testid="game-code"
    >
      {{ gameCode }}
    </p>
    <p class="text-fg-muted" :class="compact ? 'text-sm' : ''">
      or go to <span class="font-semibold break-all text-fg">{{ joinUrl }}</span>
    </p>
  </section>
</template>
