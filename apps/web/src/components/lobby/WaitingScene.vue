<script setup lang="ts">
import LoadingTiles from '../ui/LoadingTiles.vue';
import TeamBadge from '../ui/TeamBadge.vue';

const { name, message, heading, note } = defineProps<{
  name: string;
  message: string;
  heading?: string | undefined;
  note?: string | undefined;
}>();
</script>

<template>
  <section class="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
    <div class="relative">
      <!-- Rings spreading from the badge, once, as the Team lands. -->
      <span class="animate-ring absolute inset-0 rounded-4xl border-4 border-highlight" />
      <TeamBadge :name="name" size="xl" class="animate-pop" data-part="badge" />
    </div>
    <div class="flex flex-col gap-1">
      <p v-if="heading" class="text-5xl font-black tracking-tight">{{ heading }}</p>
      <p v-if="note" class="text-lg">{{ note }}</p>
      <p class="text-xl font-bold text-fg-muted" role="status">{{ message }}</p>
    </div>
    <LoadingTiles small class="text-highlight" />
  </section>
</template>
