<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue';
import { computed, useId } from 'vue';
import type { LoadedQuiz } from '@/lib/loaded-quiz.ts';
import BaseButton from '../ui/BaseButton.vue';

const { quiz } = defineProps<{ quiz: LoadedQuiz }>();
/** Another Question of the Quiz, or null to write one's own. */
const emit = defineEmits<{ move: [position: number | null] }>();

const id = useId();
const OWN = 'own';
const total = computed(() => quiz.questions.length);

function onPick(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  emit('move', value === OWN ? null : Number(value));
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <p class="text-sm text-fg-muted wrap-anywhere">
      {{ quiz.name }}: {{ quiz.asked.length }} of {{ total }} asked
    </p>
    <div class="flex items-center gap-2">
      <BaseButton
        variant="secondary"
        aria-label="Previous question in the quiz"
        :disabled="quiz.position === null || quiz.position === 0"
        @click="emit('move', (quiz.position ?? 0) - 1)"
      >
        <ChevronLeft class="size-6" aria-hidden="true" />
      </BaseButton>
      <label class="sr-only" :for="`${id}-pick`">Question from the quiz</label>
      <select
        :id="`${id}-pick`"
        class="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-border-strong bg-surface px-3 font-bold text-fg"
        :value="quiz.position === null ? OWN : String(quiz.position)"
        @change="onPick"
      >
        <option v-for="(_, index) in quiz.questions" :key="index" :value="String(index)">
          Question {{ index + 1 }} of {{ total }}{{ quiz.asked.includes(index) ? ' (asked)' : '' }}
        </option>
        <option :value="OWN">Write my own</option>
      </select>
      <BaseButton
        variant="secondary"
        aria-label="Next question in the quiz"
        :disabled="quiz.position === null || quiz.position >= total - 1"
        @click="emit('move', (quiz.position ?? 0) + 1)"
      >
        <ChevronRight class="size-6" aria-hidden="true" />
      </BaseButton>
    </div>
  </div>
</template>
