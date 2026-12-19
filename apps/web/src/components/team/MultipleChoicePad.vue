<script setup lang="ts">
import { OPTION_LETTERS } from '@quick-quiz/game';
import { optionHue } from '@/lib/hues.ts';
import BaseButton from '../ui/BaseButton.vue';

const { options, disabled } = defineProps<{
  options: string[];
  /** True while an answer is on its way. */
  disabled?: boolean;
}>();

const emit = defineEmits<{ answer: [letter: string] }>();
</script>

<template>
  <div class="flex flex-1 flex-col gap-3" role="group" aria-label="Answer pad">
    <BaseButton
      v-for="(option, index) in options"
      :key="index"
      size="xl"
      block
      variant="tile"
      :disabled="disabled"
      class="max-h-36 flex-1 justify-start py-2 text-left"
      :class="optionHue(index)"
      @click="emit('answer', OPTION_LETTERS[index] ?? '')"
    >
      <span class="w-8 shrink-0 text-3xl font-black">{{ OPTION_LETTERS[index] }}</span>
      <span class="min-w-0 flex-1 text-xl font-bold wrap-anywhere">{{ option }}</span>
    </BaseButton>
  </div>
</template>
