<script setup lang="ts">
import { Check, Zap } from '@lucide/vue';
import {
  OPTION_LETTERS,
  type HostQuestionView,
  type LeaderboardEntry,
  type TeamResult,
} from '@quick-quiz/game';
import { computed } from 'vue';
import { optionHue } from '@/lib/hues.ts';
import CountdownBar from '../game/CountdownBar.vue';
import BaseButton from '../ui/BaseButton.vue';
import ConfirmDialog from '../ui/ConfirmDialog.vue';

const { question, teams, msLeft, hideAnswers, pending } = defineProps<{
  question: HostQuestionView;
  teams: LeaderboardEntry[];
  /** Time left on the server's clock while Open. */
  msLeft: number;
  /** The room can see this screen: keep the answer and what Teams picked off it until the reveal. */
  hideAnswers?: boolean;
  /** True while the server is answering; disables the controls. */
  pending?: boolean;
}>();

const emit = defineEmits<{ close: []; reveal: []; cancel: [] }>();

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
const revealed = computed(() => question.status === 'revealed');
const showAnswer = computed(() => revealed.value || (inPlay.value && !hideAnswers));
const heading = computed(() => (inPlay.value ? 'On now' : 'Last question'));

/** How an answer reads on screen: a Multiple Choice answer gets its option's text. */
function describe(answer: string): string {
  const index = OPTION_LETTERS.indexOf(answer as (typeof OPTION_LETTERS)[number]);
  const option = options.value[index];
  return option === undefined ? answer : `${answer}: ${option}`;
}

interface Row {
  teamId: string;
  name: string;
  answer: string | null;
  label: string;
  tone: string;
  fastest: boolean;
  points?: number;
}

const tones = { correct: 'text-success', wrong: 'text-danger', none: 'text-fg-muted' };

/** In the order answers arrived, then everyone else, so rows don't jump at the reveal. */
const rows = computed<Row[]>(() => {
  const arrival = new Map(question.answeredTeamIds.map((id, index) => [id, index]));
  const place = (row: Row) => arrival.get(row.teamId) ?? arrival.size;
  return (question.results ? resultRows(question.results) : answerRows()).sort(
    (a, b) => place(a) - place(b) || a.name.localeCompare(b.name),
  );
});

const fastest = computed(() =>
  revealed.value ? rows.value.find((row) => row.fastest) : undefined,
);

function resultRows(results: readonly TeamResult[]): Row[] {
  const labels = { correct: 'Correct', wrong: 'Wrong', 'no-answer': 'No answer' };
  return results.map((result) => ({
    ...result,
    name: names.value.get(result.teamId) ?? 'A team that left',
    label: labels[result.outcome],
    tone: result.outcome === 'no-answer' ? tones.none : tones[result.outcome],
  }));
}

function answerRows(): Row[] {
  if (!showAnswer.value) return [];
  const answers = new Map((question.answers ?? []).map((given) => [given.teamId, given]));
  const first = setup.value.fastestBonus > 0 && question.answers?.find(({ correct }) => correct);
  return teams.map((team) => {
    const given = answers.get(team.id);
    const row = { teamId: team.id, name: team.name, answer: given?.answer ?? null };
    if (!given) {
      const label = question.status === 'open' ? 'Thinking…' : 'No answer';
      return { ...row, label, tone: tones.none, fastest: false };
    }
    return {
      ...row,
      label: given.correct ? 'Correct' : 'Wrong',
      tone: given.correct ? tones.correct : tones.wrong,
      fastest: first !== false && first?.teamId === team.id,
    };
  });
}

function signed(points: number): string {
  if (points > 0) return `+${String(points)}`;
  if (points < 0) return `−${String(-points)}`;
  return '0';
}
</script>

<template>
  <section
    class="@container flex flex-col gap-6 rounded-3xl bg-surface p-5"
    :aria-label="`Question ${String(question.number)}`"
  >
    <div class="flex flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-xl font-display font-extrabold">{{ heading }}</h2>
        <p class="rounded-full border border-border px-3 py-1 text-sm font-semibold">
          {{ statusLabel }}
        </p>
      </div>
      <ul class="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label="Rules">
        <li class="rounded-full bg-surface-sunken px-3 py-1">{{ typeLabel }}</li>
        <li class="rounded-full bg-surface-sunken px-3 py-1">{{ setup.points }} points</li>
        <li v-if="setup.fastestBonus > 0" class="rounded-full bg-surface-sunken px-3 py-1">
          +{{ setup.fastestBonus }} for the fastest
        </li>
        <li v-if="setup.evilMode" class="rounded-full bg-wrong px-3 py-1 text-on-hue">
          😈 Evil Mode: wrong answers lose points
        </li>
      </ul>
    </div>

    <p
      class="text-2xl leading-tight font-display font-black text-balance break-words @lg:text-3xl @3xl:text-5xl"
      :class="setup.text ? '' : 'text-fg-muted'"
    >
      {{ setup.text || 'Read the question aloud.' }}
    </p>

    <ol v-if="options.length > 0" class="grid gap-3 @lg:grid-cols-2">
      <li
        v-for="(option, index) in options"
        :key="index"
        class="flex min-h-14 items-center gap-3 rounded-2xl px-4 py-2 text-lg font-bold"
        :class="
          revealed && setup.answerKey !== OPTION_LETTERS[index]
            ? 'bg-surface-sunken text-fg-muted'
            : [
                optionHue(index),
                'text-on-hue',
                revealed ? 'animate-pop outline-4 outline-offset-2 outline-highlight' : '',
              ]
        "
      >
        <span class="text-2xl font-display font-black">{{ OPTION_LETTERS[index] }}</span>
        <span class="min-w-0 wrap-anywhere">{{ option }}</span>
        <span
          v-if="showAnswer && setup.answerKey === OPTION_LETTERS[index]"
          class="ml-auto flex items-center gap-1 text-base font-display font-extrabold"
          ><Check class="size-6" stroke-width="3" aria-hidden="true" />Correct</span
        >
      </li>
    </ol>

    <div
      v-if="showAnswer"
      :key="question.status === 'revealed' ? 'revealed' : 'in-play'"
      class="flex flex-col gap-1 rounded-2xl p-4"
      :class="revealed ? 'animate-pop bg-correct text-on-hue' : 'bg-surface-sunken'"
      :role="revealed ? 'status' : undefined"
    >
      <p class="text-sm font-semibold">
        {{ revealed ? 'The answer' : 'The answer (phones can’t see it yet)' }}
      </p>
      <p class="flex flex-wrap items-baseline gap-x-4 text-3xl font-display font-black break-words">
        <span>{{ setup.answerText }}</span>
        <span
          v-if="setup.answerType !== 'numbers'"
          class="text-2xl"
          :aria-label="`Answer key ${setup.answerKey}`"
          >{{ setup.answerKey }}</span
        >
      </p>
      <p v-if="fastest" class="mt-1 flex items-center gap-2 font-semibold">
        <Zap class="size-5 fill-current" aria-hidden="true" />Fastest: {{ fastest.name }}
      </p>
    </div>

    <!-- The timer stays at 0 until the reveal, then folds away, so nothing jumps. -->
    <Transition name="fold">
      <div v-if="inPlay" class="grid grid-rows-[1fr]">
        <div class="flex min-h-0 flex-col gap-4 overflow-hidden">
          <CountdownBar :ms-left="msLeft" :total-ms="setup.timerSeconds * 1000" />
          <p role="status" class="text-xl font-semibold text-fg-muted">
            <span v-if="question.status === 'closed'" class="text-fg"
              >Time’s up! Answers are closed.</span
            >
            {{ question.answeredTeamIds.length }} of {{ teams.length }}
            {{ teams.length === 1 ? 'team has' : 'teams have' }} answered
          </p>
        </div>
      </div>
    </Transition>

    <table v-if="rows.length > 0" class="w-full border-separate border-spacing-y-1">
      <caption class="sr-only">
        Answers
      </caption>
      <thead class="text-left text-sm text-fg-muted">
        <tr>
          <th scope="col" class="pr-2 font-semibold">Team</th>
          <th scope="col" class="px-2 font-semibold">Answer</th>
          <th scope="col" class="px-2 font-semibold">Result</th>
          <th v-if="revealed" scope="col" class="pl-2 text-right font-semibold">Points</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.teamId">
          <td class="py-1 pr-2 font-semibold wrap-anywhere">
            {{ row.name }}
            <span v-if="row.fastest" class="ml-1 text-sm font-bold whitespace-nowrap">
              <Zap class="inline size-4" aria-hidden="true" />Fastest
            </span>
          </td>
          <td class="px-2 py-1 wrap-anywhere">
            {{ row.answer === null ? '—' : describe(row.answer) }}
          </td>
          <td class="px-2 py-1 font-semibold" :class="row.tone">{{ row.label }}</td>
          <td
            v-if="row.points !== undefined"
            class="py-1 pl-2 text-right font-display font-black tabular-nums"
          >
            {{ signed(row.points) }}
          </td>
        </tr>
      </tbody>
    </table>

    <p v-if="question.status === 'cancelled'" class="text-lg">
      This question was cancelled. Nobody scored.
    </p>

    <div v-if="inPlay" class="action-bar">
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
      <ConfirmDialog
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
