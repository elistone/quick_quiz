<script setup lang="ts">
import type { Connection } from '@/stores/game-session.ts';

const { connection } = defineProps<{ connection: Connection }>();
</script>

<template>
  <div role="status" aria-live="polite">
    <p
      v-if="connection === 'reconnecting'"
      class="rounded-xl bg-surface-sunken px-4 py-2 text-center text-sm font-medium"
    >
      Connection lost. Reconnecting…
    </p>
  </div>
</template>
