<script setup lang="ts">
const { gameCode, joinUrl } = defineProps<{
  gameCode: string;
  /** Full link Teams can open to join with the code pre-filled. */
  joinUrl: string;
}>();
</script>

<template>
  <section
    class="flex flex-col items-center gap-3 rounded-3xl bg-surface p-8 text-center shadow-sm"
    aria-labelledby="game-code-heading"
  >
    <h2 id="game-code-heading" class="text-lg font-semibold text-fg-muted">Join with Game Code</h2>
    <p
      class="font-mono text-7xl font-extrabold tracking-[0.25em] text-fg sm:text-8xl"
      :aria-label="gameCode.split('').join(' ')"
      data-testid="game-code"
    >
      {{ gameCode }}
    </p>
    <p class="text-fg-muted">
      or go to <span class="font-semibold break-all text-fg">{{ joinUrl }}</span>
    </p>
  </section>
</template>
