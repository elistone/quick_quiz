<script setup lang="ts">
import { Hourglass, Lock } from '@lucide/vue';
import { OPTION_LETTERS, type TeamQuestionView } from '@quick-quiz/game';
import { computed } from 'vue';
import { optionHue } from '@/lib/hues.ts';
import CountdownRing from '../game/CountdownRing.vue';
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
const timeUp = computed(() => question.status !== 'open' || msLeft <= 0);
/**
 * The pad shows until this Team answers or time runs out; then the whole screen says which.
 * An answer sent in the last second may still count, so wait for the server before saying.
 */
const padShown = computed(() => !answered.value && (pending || !timeUp.value));

/** The chosen option's place, or -1 when the answer isn't an option. */
const chosenOption = computed(() =>
  question.options && question.yourAnswer !== null
    ? OPTION_LETTERS.indexOf(question.yourAnswer as (typeof OPTION_LETTERS)[number])
    : -1,
);

/** How this Team's answer reads back: a Multiple Choice letter gets its option's text. */
const yourAnswer = computed(() => {
  const option = question.options?.[chosenOption.value];
  return option === undefined ? question.yourAnswer : `${question.yourAnswer ?? ''}: ${option}`;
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
    <div class="flex items-start gap-4">
      <p
        v-if="question.text"
        class="min-w-0 flex-1 self-center text-2xl leading-tight font-extrabold break-words"
      >
        {{ question.text }}
      </p>
      <p v-else class="flex-1 self-center text-xl font-bold">
        Listen to the Host for the question.
      </p>
      <CountdownRing
        v-if="question.status === 'open'"
        :ms-left="msLeft"
        :total-ms="question.timerSeconds * 1000"
      />
    </div>

    <!-- Always here, so screen readers hear it change; it fills the screen once there's news. -->
    <div
      role="status"
      class="empty:-mb-3"
      :class="
        padShown
          ? 'text-center font-bold'
          : [
              'flex flex-1 animate-pop flex-col items-center justify-center gap-4 rounded-4xl p-6 text-center',
              answered
                ? chosenOption >= 0
                  ? [optionHue(chosenOption), 'text-on-hue']
                  : 'bg-highlight text-on-highlight'
                : 'bg-surface',
            ]
      "
    >
      <template v-if="answered">
        <Lock class="size-14" stroke-width="2.5" aria-hidden="true" />
        <p class="max-w-full text-xl font-bold">
          Locked in:
          <span class="block text-5xl leading-tight font-black wrap-anywhere">{{
            yourAnswer
          }}</span>
        </p>
        <p class="font-semibold">
          {{ timeUp ? 'Here comes the answer…' : 'No changing your mind now!' }}
        </p>
      </template>
      <template v-else-if="timeUp && !pending">
        <Hourglass class="size-14" stroke-width="2.5" aria-hidden="true" />
        <p class="text-lg font-bold">
          <span class="block text-5xl leading-tight font-black">Time’s up!</span>
          You didn’t answer this one.
        </p>
      </template>
      <p v-else-if="pending">Sending…</p>
    </div>
    <p v-if="error" role="alert" class="text-center font-bold text-danger">{{ error }}</p>

    <template v-if="padShown">
      <LettersPad
        v-if="question.answerType === 'letters'"
        :disabled="pending"
        @answer="(a) => emit('answer', a)"
      />
      <MultipleChoicePad
        v-else-if="question.answerType === 'multiple'"
        :options="question.options ?? []"
        :disabled="pending"
        @answer="(a) => emit('answer', a)"
      />
      <NumbersPad v-else :disabled="pending" @answer="(a) => emit('answer', a)" />
    </template>
  </section>
</template>
