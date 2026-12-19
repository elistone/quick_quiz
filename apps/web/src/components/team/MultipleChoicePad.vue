<script setup lang="ts">
import { Check } from '@lucide/vue';
import { OPTION_LETTERS } from '@quick-quiz/game';
import { optionHue } from '@/lib/hues.ts';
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
  <div class="flex flex-1 flex-col gap-3" role="group" aria-label="Answer pad">
    <BaseButton
      v-for="(option, index) in options"
      :key="index"
      size="xl"
      block
      variant="tile"
      :disabled="disabled"
      :aria-pressed="chosen === OPTION_LETTERS[index]"
      class="max-h-36 flex-1 justify-start py-2 text-left"
      :class="[
        optionHue(index),
        chosen === OPTION_LETTERS[index]
          ? 'outline-4 outline-offset-2 outline-highlight disabled:opacity-100'
          : 'disabled:opacity-35',
      ]"
      @click="emit('answer', OPTION_LETTERS[index] ?? '')"
    >
      <span class="w-8 shrink-0 text-3xl font-black">{{ OPTION_LETTERS[index] }}</span>
      <span class="min-w-0 flex-1 text-xl font-bold wrap-anywhere">{{ option }}</span>
      <Check
        v-if="chosen === OPTION_LETTERS[index]"
        class="size-7 shrink-0"
        stroke-width="3"
        aria-hidden="true"
      />
    </BaseButton>
  </div>
</template>
