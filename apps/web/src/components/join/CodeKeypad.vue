<script setup lang="ts">
import { ArrowRight, Delete } from '@lucide/vue';
import { GAME_CODE_ALPHABET } from '@quick-quiz/game';
import BaseButton from '../ui/BaseButton.vue';

const { full, empty } = defineProps<{
  /** All the letters are in. */
  full: boolean;
  empty: boolean;
}>();

const emit = defineEmits<{ press: [letter: string]; delete: [] }>();
</script>

<template>
  <!-- Only the letters a Game Code can have, so there is nothing to mistype. -->
  <div class="grid grid-cols-5 gap-2" role="group" aria-label="Letters">
    <BaseButton
      v-for="letter in GAME_CODE_ALPHABET"
      :key="letter"
      size="key"
      variant="key"
      :disabled="full"
      @click="emit('press', letter)"
      >{{ letter }}</BaseButton
    >
    <BaseButton
      size="key"
      variant="key"
      class="col-span-2"
      aria-label="Delete last letter"
      :disabled="empty"
      @click="emit('delete')"
    >
      <Delete class="size-7" aria-hidden="true" />
    </BaseButton>
    <BaseButton type="submit" size="key" class="col-span-3" :disabled="!full">
      Next<ArrowRight class="size-6" aria-hidden="true" />
    </BaseButton>
  </div>
</template>
