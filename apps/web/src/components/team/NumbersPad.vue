<script setup lang="ts">
import { Delete } from '@lucide/vue';
import { MAX_NUMBER_DIGITS } from '@quick-quiz/game';
import { computed, ref } from 'vue';
import BaseButton from '../ui/BaseButton.vue';

const { disabled, chosen } = defineProps<{
  /** Locked: answered already, or not Open. */
  disabled?: boolean;
  /** This Team's answer, if it gave one. */
  chosen?: string | null | undefined;
}>();

const emit = defineEmits<{ answer: [digits: string] }>();

const typed = ref('');
const shown = computed(() => chosen ?? typed.value);
const full = computed(() => typed.value.length >= MAX_NUMBER_DIGITS);

function press(digit: string) {
  if (!full.value) typed.value += digit;
}

function backspace() {
  typed.value = typed.value.slice(0, -1);
}

function send() {
  if (typed.value) emit('answer', typed.value);
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <output
      class="flex min-h-20 items-center justify-end rounded-2xl border border-border bg-surface px-5 font-mono text-4xl font-bold tabular-nums break-all"
      aria-live="polite"
      :aria-label="shown ? `Your answer: ${shown}` : 'Your answer: nothing typed yet'"
    >
      {{ shown || '–' }}
    </output>
    <div class="grid grid-cols-3 gap-2" role="group" aria-label="Number pad">
      <BaseButton
        v-for="digit in ['1', '2', '3', '4', '5', '6', '7', '8', '9']"
        :key="digit"
        size="xl"
        variant="secondary"
        class="font-mono"
        :disabled="disabled || full"
        @click="press(digit)"
      >
        {{ digit }}
      </BaseButton>
      <BaseButton
        size="xl"
        variant="secondary"
        aria-label="Delete last digit"
        :disabled="disabled || !typed"
        @click="backspace"
      >
        <Delete class="size-7" aria-hidden="true" />
      </BaseButton>
      <BaseButton
        size="xl"
        variant="secondary"
        class="font-mono"
        :disabled="disabled || full"
        @click="press('0')"
      >
        0
      </BaseButton>
      <BaseButton size="xl" :disabled="disabled || !typed" @click="send">Send</BaseButton>
    </div>
  </div>
</template>
