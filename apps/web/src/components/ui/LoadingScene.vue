<script setup lang="ts">
import LoadingTiles from './LoadingTiles.vue';

const { message } = defineProps<{ message: string }>();
</script>

<template>
  <div class="flex flex-1 flex-col items-center justify-center gap-6 text-center">
    <LoadingTiles />
    <p role="status" class="text-xl font-bold text-fg-muted">{{ message }}</p>
  </div>
</template>
