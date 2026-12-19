<script setup lang="ts">
import { Lock } from '@lucide/vue';
import { OPTION_LETTERS, type TeamQuestionView } from '@quick-quiz/game';
import { computed } from 'vue';
import CountdownBar from '../game/CountdownBar.vue';
import LettersPad from './LettersPad.vue';
import MultipleChoicePad from './MultipleChoicePad.vue';
import NumbersPad from './NumbersPad.vue';

const { question, msLeft, pending, error } = defineProps<{
  /** Open or Closed. Phones never know the answer before the reveal. */
  question: TeamQuestionView;
  /** Time left on the server's clock while Open. */
  msLeft: number;
  /** True while the answer is on its way. */
  pending?: boolean;
  /** Why the server refused the answer. */
  error?: string | undefined;
}>();

const emit = defineEmits<{ answer: [answer: string] }>();

const answered = computed(() => question.yourAnswer !== null);
const locked = computed(
  () => pending || answered.value || question.status !== 'open' || msLeft <= 0,
);

/** How this Team's answer reads back: a Multiple Choice letter gets its option's text. */
const yourAnswer = computed(() => {
  const answer = question.yourAnswer;
  if (answer === null) return null;
  const index = OPTION_LETTERS.indexOf(answer as (typeof OPTION_LETTERS)[number]);
  const option = question.options?.[index];
  return option === undefined ? answer : `${answer}: ${option}`;
});
</script>

<template>
  <section class="flex flex-1 flex-col gap-3" :aria-label="`Question ${String(question.number)}`">
    <p
      v-if="question.evilMode"
      class="rounded-2xl bg-wrong px-4 py-2 text-center font-bold text-on-hue"
    >
      😈 Evil Mode: wrong answers lose points
    </p>
    <p v-if="question.text" class="text-2xl leading-tight font-extrabold break-words">
      {{ question.text }}
    </p>
    <p v-else class="text-lg text-fg-muted">Listen to the Host for the question.</p>

    <CountdownBar
      v-if="question.status === 'open'"
      :ms-left="msLeft"
      :total-ms="question.timerSeconds * 1000"
    />

    <div role="status" class="text-lg font-bold empty:-mb-3">
      <p v-if="yourAnswer !== null" class="flex items-center gap-2">
        <Lock class="size-5" aria-hidden="true" />Locked in: {{ yourAnswer }}
      </p>
      <p v-else-if="question.status === 'closed' || msLeft <= 0">
        Time’s up! You didn’t answer this one.
      </p>
      <p v-else-if="pending">Sending…</p>
    </div>
    <p v-if="error" role="alert" class="font-medium text-danger">{{ error }}</p>

    <LettersPad
      v-if="question.answerType === 'letters'"
      :disabled="locked"
      :chosen="question.yourAnswer"
      @answer="(a) => emit('answer', a)"
    />
    <MultipleChoicePad
      v-else-if="question.answerType === 'multiple'"
      :options="question.options ?? []"
      :disabled="locked"
      :chosen="question.yourAnswer"
      @answer="(a) => emit('answer', a)"
    />
    <NumbersPad
      v-else
      :disabled="locked"
      :chosen="question.yourAnswer"
      @answer="(a) => emit('answer', a)"
    />
  </section>
</template>
