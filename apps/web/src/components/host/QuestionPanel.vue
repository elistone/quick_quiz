<script setup lang="ts">
import { Zap } from '@lucide/vue';
import {
  OPTION_LETTERS,
  type HostQuestionView,
  type LeaderboardEntry,
  type Outcome,
} from '@quick-quiz/game';
import { computed } from 'vue';
import CountdownBar from '../game/CountdownBar.vue';
import BaseButton from '../ui/BaseButton.vue';
import ConfirmDialog from '../ui/ConfirmDialog.vue';

const { question, teams, msLeft, pending } = defineProps<{
  question: HostQuestionView;
  teams: LeaderboardEntry[];
  /** Time left on the server's clock while Open. */
  msLeft: number;
  /** True while the server is answering; disables the controls. */
  pending?: boolean;
}>();

const emit = defineEmits<{ close: []; reveal: []; cancel: []; next: [] }>();

const setup = computed(() => question.setup);
const typeLabel = computed(
  () =>
    ({ letters: 'Letters', multiple: 'Multiple choice', numbers: 'Numbers' })[
      setup.value.answerType
    ],
);
const statusLabel = computed(
  () =>
    ({ open: 'Open', closed: 'Closed', revealed: 'Revealed', cancelled: 'Cancelled' })[
      question.status
    ],
);
const options = computed(() => (setup.value.answerType === 'multiple' ? setup.value.options : []));
const names = computed(() => new Map(teams.map((team) => [team.id, team.name])));
const inPlay = computed(() => question.status === 'open' || question.status === 'closed');

/** How an answer reads on screen: a Multiple Choice answer gets its option's text. */
function describe(answer: string): string {
  const index = OPTION_LETTERS.indexOf(answer as (typeof OPTION_LETTERS)[number]);
  const option = options.value[index];
  return option === undefined ? answer : `${answer}: ${option}`;
}

const outcomeLabel: Record<Outcome, string> = {
  correct: 'Correct',
  wrong: 'Wrong',
  'no-answer': 'No answer',
};

const results = computed(() =>
  (question.results ?? []).map((result) => ({
    ...result,
    name: names.value.get(result.teamId) ?? 'A team that left',
  })),
);
const fastest = computed(() => results.value.find((result) => result.fastest));

function signed(points: number): string {
  if (points > 0) return `+${String(points)}`;
  if (points < 0) return `−${String(-points)}`;
  return '0';
}
</script>

<template>
  <section
    class="flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-sm"
    :aria-label="`Question ${String(question.number)}`"
  >
    <ul class="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label="Rules">
      <li class="rounded-full bg-surface-sunken px-3 py-1">{{ typeLabel }}</li>
      <li class="rounded-full bg-surface-sunken px-3 py-1">{{ setup.points }} points</li>
      <li v-if="setup.fastestBonus > 0" class="rounded-full bg-surface-sunken px-3 py-1">
        +{{ setup.fastestBonus }} for the fastest
      </li>
      <li v-if="setup.evilMode" class="rounded-full bg-surface-sunken px-3 py-1">
        😈 Evil Mode: wrong answers lose points
      </li>
      <li class="ml-auto rounded-full border border-border px-3 py-1">{{ statusLabel }}</li>
    </ul>

    <p class="text-3xl font-bold break-words" :class="setup.text ? '' : 'text-fg-muted'">
      {{ setup.text || 'Read the question aloud.' }}
    </p>

    <ol v-if="options.length > 0" class="grid gap-2 sm:grid-cols-2">
      <li
        v-for="(option, index) in options"
        :key="index"
        class="flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-lg"
        :class="
          question.status === 'revealed' && setup.answerKey === OPTION_LETTERS[index]
            ? 'border-success'
            : 'border-border'
        "
      >
        <span class="font-mono font-extrabold">{{ OPTION_LETTERS[index] }}</span>
        <span class="break-words">{{ option }}</span>
        <span
          v-if="question.status === 'revealed' && setup.answerKey === OPTION_LETTERS[index]"
          class="ml-auto text-sm font-bold text-success"
          >Correct</span
        >
      </li>
    </ol>

    <CountdownBar
      v-if="question.status === 'open'"
      :ms-left="msLeft"
      :total-ms="setup.timerSeconds * 1000"
    />
    <p v-else-if="question.status === 'closed'" class="text-xl font-semibold">
      Time’s up! Answers are closed.
    </p>

    <p v-if="inPlay" role="status" class="text-lg text-fg-muted">
      {{ question.answeredTeamIds.length }} of {{ teams.length }}
      {{ teams.length === 1 ? 'team has' : 'teams have' }} answered
    </p>

    <template v-if="question.status === 'revealed'">
      <div class="flex flex-col gap-1 rounded-2xl bg-surface-sunken p-5" role="status">
        <p class="text-sm font-semibold text-fg-muted">The answer</p>
        <p class="flex flex-wrap items-baseline gap-x-4 text-4xl font-extrabold break-words">
          <span>{{ setup.answerText }}</span>
          <span
            v-if="setup.answerType !== 'numbers'"
            class="font-mono text-2xl text-fg-muted"
            :aria-label="`Answer key ${setup.answerKey}`"
            >{{ setup.answerKey }}</span
          >
        </p>
        <p v-if="fastest" class="mt-2 flex items-center gap-2 text-lg font-semibold">
          <Zap class="size-5" aria-hidden="true" />Fastest: {{ fastest.name }}
        </p>
      </div>

      <table v-if="results.length > 0" class="w-full border-separate border-spacing-y-1 text-lg">
        <thead class="text-left text-sm text-fg-muted">
          <tr>
            <th scope="col" class="px-3 font-semibold">Team</th>
            <th scope="col" class="px-3 font-semibold">Answer</th>
            <th scope="col" class="px-3 font-semibold">Result</th>
            <th scope="col" class="px-3 text-right font-semibold">Points</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="result in results" :key="result.teamId">
            <td class="px-3 py-1 font-semibold break-words">
              {{ result.name }}
              <span v-if="result.fastest" class="ml-1 text-sm font-bold">
                <Zap class="inline size-4" aria-hidden="true" />Fastest
              </span>
            </td>
            <td class="px-3 py-1 font-mono">
              {{ result.answer === null ? '—' : describe(result.answer) }}
            </td>
            <td
              class="px-3 py-1 font-semibold"
              :class="{
                'text-success': result.outcome === 'correct',
                'text-danger': result.outcome === 'wrong',
                'text-fg-muted': result.outcome === 'no-answer',
              }"
            >
              {{ outcomeLabel[result.outcome] }}
            </td>
            <td class="px-3 py-1 text-right font-mono font-bold tabular-nums">
              {{ signed(result.points) }}
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <p v-if="question.status === 'cancelled'" class="text-lg">
      This question was cancelled. Nobody scored.
    </p>

    <div class="flex flex-wrap gap-3">
      <BaseButton
        v-if="question.status === 'open'"
        variant="secondary"
        size="lg"
        :disabled="pending"
        @click="emit('close')"
      >
        Close answers now
      </BaseButton>
      <BaseButton
        v-if="question.status === 'closed'"
        size="lg"
        :disabled="pending"
        @click="emit('reveal')"
      >
        Reveal the answer
      </BaseButton>
      <BaseButton v-if="!inPlay" size="lg" @click="emit('next')">Next question</BaseButton>
      <ConfirmDialog
        v-if="inPlay"
        title="Cancel this question?"
        description="Answers are thrown away and nobody scores."
        confirm-label="Cancel question"
        cancel-label="Keep it"
        @confirm="emit('cancel')"
      >
        <template #trigger>
          <BaseButton variant="ghost" size="lg" :disabled="pending">Cancel question</BaseButton>
        </template>
      </ConfirmDialog>
    </div>
  </section>
</template>
