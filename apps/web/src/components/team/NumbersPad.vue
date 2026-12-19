<script setup lang="ts">
import { Delete } from '@lucide/vue';
import { MAX_NUMBER_DIGITS } from '@quick-quiz/game';
import { computed, ref, useTemplateRef } from 'vue';
import { markTapped } from '@/lib/move.ts';
import BaseButton from '../ui/BaseButton.vue';

const { disabled } = defineProps<{
  /** True while an answer is on its way. */
  disabled?: boolean;
}>();

const emit = defineEmits<{ answer: [digits: string] }>();

const typed = ref('');
const display = useTemplateRef('display');
const full = computed(() => typed.value.length >= MAX_NUMBER_DIGITS);

function press(digit: string) {
  if (!full.value) typed.value += digit;
}

function backspace() {
  typed.value = typed.value.slice(0, -1);
}

function send() {
  if (!typed.value) return;
  markTapped(display.value);
  emit('answer', typed.value);
}
</script>

<template>
  <div class="mt-auto flex animate-rise flex-col gap-3">
    <output
      ref="display"
      class="flex min-h-18 items-center justify-end rounded-2xl border-2 border-border-strong bg-surface px-5 text-4xl font-display font-black tabular-nums break-all"
      aria-live="polite"
      :aria-label="typed ? `Your answer: ${typed}` : 'Your answer: nothing typed yet'"
    >
      {{ typed || '–' }}
    </output>
    <div class="grid grid-cols-3 gap-2" role="group" aria-label="Number pad">
      <BaseButton
        v-for="digit in ['1', '2', '3', '4', '5', '6', '7', '8', '9']"
        :key="digit"
        size="key"
        variant="key"
        :disabled="disabled || full"
        @click="press(digit)"
      >
        {{ digit }}
      </BaseButton>
      <BaseButton
        size="key"
        variant="key"
        aria-label="Delete last digit"
        :disabled="disabled || !typed"
        @click="backspace"
      >
        <Delete class="size-7" aria-hidden="true" />
      </BaseButton>
      <BaseButton size="key" variant="key" :disabled="disabled || full" @click="press('0')">
        0
      </BaseButton>
      <BaseButton size="key" :disabled="disabled || !typed" @click="send">Send</BaseButton>
    </div>
  </div>
</template>
