<script setup lang="ts">
import type { Connection } from '@/stores/game-session.ts';

const { connection } = defineProps<{ connection: Connection }>();
</script>

<template>
  <div role="status" aria-live="polite" class="empty:-mb-4">
    <p
      v-if="connection === 'reconnecting'"
      class="rounded-xl bg-highlight px-4 py-2 text-center font-bold text-on-highlight"
    >
      Connection lost. Reconnecting…
    </p>
  </div>
</template>
