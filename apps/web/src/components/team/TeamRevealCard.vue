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
      correct: { label: 'Correct!', icon: Check, tone: 'bg-correct text-on-hue' },
      wrong: { label: 'Wrong', icon: X, tone: 'bg-wrong text-on-hue' },
      'no-answer': { label: 'No answer', icon: Minus, tone: 'bg-surface-sunken text-fg' },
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
    class="-mx-4 -mt-4 -mb-[max(1rem,env(safe-area-inset-bottom))] flex flex-1 flex-col justify-center gap-6 p-6 text-center"
    :class="outcome.tone"
    :aria-label="`Question ${String(question.number)}: the answer`"
    data-testid="reveal"
  >
    <ConfettiBurst v-if="reveal.youWereFastest" />
    <div class="flex flex-col items-center gap-2">
      <component
        :is="outcome.icon"
        class="size-20"
        :class="reveal.outcome === 'wrong' ? 'animate-shake' : 'animate-pop'"
        style="animation-delay: 250ms"
        stroke-width="3.5"
        aria-hidden="true"
      />
      <p class="text-4xl font-display font-black" role="status">
        {{ outcome.label }}
        <span class="block text-2xl font-display font-extrabold">{{ points }}</span>
      </p>
    </div>

    <div
      class="flex animate-rise flex-col gap-1 rounded-2xl bg-surface p-5 text-fg"
      style="animation-delay: 150ms"
    >
      <p class="text-sm font-semibold text-fg-muted">The answer was</p>
      <p
        class="flex flex-wrap items-baseline justify-center gap-x-3 text-4xl font-display font-black break-words"
      >
        <span>{{ reveal.answerText }}</span>
        <span
          v-if="question.answerType !== 'numbers'"
          class="text-2xl text-fg-muted"
          :aria-label="`Answer key ${reveal.answerKey}`"
          >{{ reveal.answerKey }}</span
        >
      </p>
      <p class="mt-2 text-fg-muted">
        You answered
        <span class="font-bold text-fg">{{
          question.yourAnswer === null ? 'nothing' : describe(question.yourAnswer)
        }}</span>
      </p>
    </div>

    <p
      v-if="fastest"
      style="animation-delay: 450ms"
      class="flex animate-pop items-center justify-center gap-2 self-center rounded-full bg-highlight px-5 py-2 text-lg font-display font-extrabold text-on-highlight"
    >
      <Zap class="size-5 fill-current" aria-hidden="true" />Fastest: {{ fastest }}
    </p>
  </section>
</template>
