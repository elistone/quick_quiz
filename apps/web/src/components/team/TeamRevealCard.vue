<script setup lang="ts">
import { Check, Minus, X, Zap } from '@lucide/vue';
import { OPTION_LETTERS, type TeamQuestionView, type TeamReveal } from '@quick-quiz/game';
import { computed } from 'vue';
import ConfettiBurst from './ConfettiBurst.vue';

const { question, reveal } = defineProps<{
  question: TeamQuestionView;
  reveal: TeamReveal;
}>();

const outcome = computed(
  () =>
    ({
      correct: { label: 'Correct!', icon: Check, tone: 'border-success' },
      wrong: { label: 'Wrong', icon: X, tone: 'border-danger' },
      'no-answer': { label: 'No answer', icon: Minus, tone: 'border-border' },
    })[reveal.outcome],
);

const points = computed(() => {
  const n = reveal.points;
  if (n > 0) return `+${String(n)} ${n === 1 ? 'point' : 'points'}`;
  if (n < 0) return `−${String(-n)} ${n === -1 ? 'point' : 'points'}`;
  return 'No points';
});

/** A Multiple Choice letter reads with its option's text. */
function describe(answer: string): string {
  const index = OPTION_LETTERS.indexOf(answer as (typeof OPTION_LETTERS)[number]);
  const option = question.options?.[index];
  return option === undefined ? answer : `${answer}: ${option}`;
}

const fastest = computed(() => {
  if (reveal.youWereFastest) return 'You!';
  return reveal.fastestTeamName;
});
</script>

<template>
  <section
    class="flex flex-col gap-4 rounded-3xl border-4 bg-surface p-6 text-center"
    :class="outcome.tone"
    :aria-label="`Question ${String(question.number)}: the answer`"
    data-testid="reveal"
  >
    <ConfettiBurst v-if="reveal.youWereFastest" />
    <p class="text-sm font-semibold text-fg-muted">The answer was</p>
    <p
      class="flex flex-wrap items-baseline justify-center gap-x-3 text-4xl font-extrabold break-words"
    >
      <span>{{ reveal.answerText }}</span>
      <span
        v-if="question.answerType !== 'numbers'"
        class="font-mono text-2xl text-fg-muted"
        :aria-label="`Answer key ${reveal.answerKey}`"
        >{{ reveal.answerKey }}</span
      >
    </p>

    <p class="flex items-center justify-center gap-2 text-2xl font-bold" role="status">
      <component :is="outcome.icon" class="size-7" aria-hidden="true" />{{ outcome.label }}
      <span>{{ points }}</span>
    </p>

    <p class="text-fg-muted">
      You answered
      <span class="font-semibold text-fg">{{
        question.yourAnswer === null ? 'nothing' : describe(question.yourAnswer)
      }}</span>
    </p>

    <p v-if="fastest" class="flex items-center justify-center gap-2 text-lg font-semibold">
      <Zap class="size-5" aria-hidden="true" />Fastest: {{ fastest }}
    </p>
  </section>
</template>
