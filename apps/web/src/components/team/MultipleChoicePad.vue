<script setup lang="ts">
import { OPTION_LETTERS } from '@quick-quiz/game';
import BaseButton from '../ui/BaseButton.vue';

const { options, disabled, chosen } = defineProps<{
  options: string[];
  /** Locked: answered already, or not Open. */
  disabled?: boolean;
  /** This Team's answer, if it gave one. */
  chosen?: string | null | undefined;
}>();

const emit = defineEmits<{ answer: [letter: string] }>();
</script>

<template>
  <div class="flex flex-col gap-2" role="group" aria-label="Answer pad">
    <BaseButton
      v-for="(option, index) in options"
      :key="index"
      size="xl"
      block
      :variant="chosen === OPTION_LETTERS[index] ? 'primary' : 'secondary'"
      :disabled="disabled"
      :aria-pressed="chosen === OPTION_LETTERS[index]"
      class="justify-start text-left"
      :class="chosen === OPTION_LETTERS[index] ? 'disabled:opacity-100' : ''"
      @click="emit('answer', OPTION_LETTERS[index] ?? '')"
    >
      <span class="font-mono font-extrabold">{{ OPTION_LETTERS[index] }}</span>
      <span class="min-w-0 text-xl font-semibold break-words">{{ option }}</span>
    </BaseButton>
  </div>
</template>
