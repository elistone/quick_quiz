<script setup lang="ts">
import { CaseUpper, Hash, ListChecks, Plus, X } from '@lucide/vue';
import {
  MAX_ANSWER_TEXT_LENGTH,
  MAX_NUMBER_DIGITS,
  MAX_OPTION_LENGTH,
  MAX_OPTIONS,
  MAX_QUESTION_TEXT_LENGTH,
  MAX_TIMER_SECONDS,
  MIN_OPTIONS,
  MIN_TIMER_SECONDS,
  OPTION_LETTERS,
  firstLetter,
  type AnswerType,
  type OpenQuestionRequest,
} from '@quick-quiz/game';
import { computed, reactive, ref, useId, watch, type Component } from 'vue';
import {
  checkDraft,
  copyDraft,
  type DraftErrors,
  type QuestionDraft,
} from '@/lib/question-draft.ts';
import { optionHue } from '@/lib/hues.ts';
import BaseButton from '../ui/BaseButton.vue';
import LoadingTiles from '../ui/LoadingTiles.vue';
import TextField from '../ui/TextField.vue';

const { draft, pending, serverError } = defineProps<{
  /** Read once: remount the editor (with a new `key`) to start another Draft. */
  draft: QuestionDraft;
  /** True while the server is answering; disables sending. */
  pending?: boolean;
  /** Why the server refused the last send. */
  serverError?: string | undefined;
}>();

const emit = defineEmits<{
  /** Every edit, so the Draft can be kept through a refresh. */
  change: [draft: QuestionDraft];
  send: [request: OpenQuestionRequest];
  discard: [];
}>();

const form = reactive(copyDraft(draft));
const errors = ref<DraftErrors>({});
const attempted = ref(false);
/** The room may be watching the Host Screen, so the answer shows as dots while it's typed. */
const hideAnswers = ref(true);
const masked = computed(() => (hideAnswers.value ? 'mask-answer' : ''));
const id = useId();

const answerTypes: { value: AnswerType; label: string; hint: string; icon: Component }[] = [
  { value: 'letters', label: 'Letters', hint: 'One letter, A to Z', icon: CaseUpper },
  { value: 'multiple', label: 'Multiple choice', hint: '2 to 6 options', icon: ListChecks },
  { value: 'numbers', label: 'Numbers', hint: 'A whole number', icon: Hash },
];

watch(
  form,
  () => {
    emit('change', copyDraft(form));
    if (attempted.value) {
      const result = checkDraft(form);
      errors.value = result.ok ? {} : result.errors;
    }
  },
  { deep: true },
);

watch(
  () => form.answerText,
  (text) => {
    if (!form.letterEdited) form.letter = firstLetter(text);
  },
);

function onLetterInput(value: string) {
  const letter = value.trim().toUpperCase();
  form.letter = letter;
  // Clearing the letter hands it back to the Answer Text from the next edit.
  form.letterEdited = letter !== '';
}

function addOption() {
  if (form.options.length < MAX_OPTIONS) form.options.push('');
}

function removeOption(index: number) {
  if (form.options.length <= MIN_OPTIONS) return;
  form.options.splice(index, 1);
  if (form.correctOption === index) form.correctOption = -1;
  else if (form.correctOption > index) form.correctOption -= 1;
}

function send() {
  attempted.value = true;
  const result = checkDraft(form);
  if (!result.ok) {
    errors.value = result.errors;
    return;
  }
  errors.value = {};
  emit('send', result.request);
}
</script>

<template>
  <form
    class="flex flex-col gap-6 rounded-3xl bg-surface p-5 sm:p-8"
    novalidate
    aria-label="Next question"
    @submit.prevent="send"
  >
    <fieldset class="flex flex-col gap-2">
      <legend class="mb-2 font-display font-extrabold">Answer type</legend>
      <div class="grid gap-2 sm:grid-cols-3">
        <label
          v-for="type in answerTypes"
          :key="type.value"
          class="flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
          :class="
            form.answerType === type.value
              ? 'border-accent bg-surface-sunken'
              : 'border-border hover:border-border-strong'
          "
        >
          <input v-model="form.answerType" type="radio" :value="type.value" class="sr-only" />
          <component :is="type.icon" class="size-7 shrink-0" aria-hidden="true" />
          <span>
            <span class="block font-bold">{{ type.label }}</span>
            <span class="block text-sm text-fg-muted">{{ type.hint }}</span>
          </span>
        </label>
      </div>
    </fieldset>

    <TextField
      v-model="form.text"
      label="Question"
      hint="Shown on phones. Leave it empty to read the question aloud."
      :error="errors.text"
      :maxlength="MAX_QUESTION_TEXT_LENGTH"
      autocomplete="off"
    />

    <label class="flex cursor-pointer items-start gap-3">
      <input v-model="hideAnswers" type="checkbox" class="mt-1 size-5 accent-accent" />
      <span>
        <span class="font-semibold">Hide answers from the room</span>
        <span class="block text-sm text-fg-muted">
          Shows dots while you type the answer. Untick to check it.
        </span>
      </span>
    </label>

    <div v-if="form.answerType === 'letters'" class="grid gap-4 sm:grid-cols-[1fr_10rem]">
      <TextField
        v-model="form.answerText"
        label="Answer"
        hint="Shown to everyone at the reveal."
        :error="errors.answerText"
        :maxlength="MAX_ANSWER_TEXT_LENGTH"
        autocomplete="off"
        :class="masked"
      />
      <TextField
        :model-value="form.letter"
        label="Answer letter"
        hint="Q/V and X/Z share a button."
        :error="errors.letter"
        autocomplete="off"
        autocapitalize="characters"
        :maxlength="1"
        class="text-center font-display font-black uppercase"
        :class="masked"
        @update:model-value="onLetterInput"
      />
    </div>

    <fieldset v-else-if="form.answerType === 'multiple'" class="flex flex-col gap-3">
      <legend class="mb-2 font-display font-extrabold">Options</legend>
      <div
        v-for="(option, index) in form.options"
        :key="index"
        class="grid grid-cols-[auto_1fr_auto_auto] items-end gap-2"
      >
        <span
          class="flex size-12 items-center justify-center rounded-xl text-xl font-display font-black text-on-hue"
          :class="optionHue(index)"
          aria-hidden="true"
          >{{ OPTION_LETTERS[index] }}</span
        >
        <TextField
          :model-value="option"
          :label="`Option ${OPTION_LETTERS[index] ?? ''}`"
          :error="errors.options && !option.trim() ? 'Needs text' : undefined"
          :maxlength="MAX_OPTION_LENGTH"
          autocomplete="off"
          @update:model-value="(value: string) => (form.options[index] = value)"
        />
        <label
          class="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 border-border-strong px-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
          :class="hideAnswers ? '' : 'has-checked:border-accent has-checked:bg-surface-sunken'"
        >
          <input
            v-model="form.correctOption"
            type="radio"
            :name="`${id}-correct`"
            :value="index"
            class="size-5 accent-accent"
            :class="hideAnswers ? 'opacity-0' : ''"
          />
          <span class="font-semibold">Correct</span>
          <span class="sr-only">answer: option {{ OPTION_LETTERS[index] }}</span>
        </label>
        <BaseButton
          variant="ghost"
          class="min-h-12"
          :disabled="form.options.length <= MIN_OPTIONS"
          :aria-label="`Remove option ${OPTION_LETTERS[index] ?? ''}`"
          @click="removeOption(index)"
        >
          <X class="size-5" aria-hidden="true" />
        </BaseButton>
      </div>
      <p v-if="errors.options" class="text-sm font-medium text-danger" role="alert">
        {{ errors.options }}
      </p>
      <p v-if="errors.correctOption" class="text-sm font-medium text-danger" role="alert">
        {{ errors.correctOption }}
      </p>
      <div>
        <BaseButton
          variant="secondary"
          :disabled="form.options.length >= MAX_OPTIONS"
          @click="addOption"
        >
          <Plus class="size-5" aria-hidden="true" />Add option
        </BaseButton>
      </div>
    </fieldset>

    <TextField
      v-else
      v-model="form.number"
      label="Answer"
      :hint="`A whole number, up to ${String(MAX_NUMBER_DIGITS)} digits.`"
      :error="errors.number"
      inputmode="numeric"
      autocomplete="off"
      :maxlength="MAX_NUMBER_DIGITS"
      class="font-bold"
      :class="masked"
    />

    <fieldset class="flex flex-col gap-4 border-t-2 border-border pt-5">
      <legend class="float-left mb-1 w-full font-display font-extrabold">Scoring and timer</legend>
      <div class="grid gap-4 sm:grid-cols-3">
        <TextField
          v-model="form.points"
          label="Points"
          :error="errors.points"
          inputmode="numeric"
          autocomplete="off"
        />
        <TextField
          v-model="form.fastestBonus"
          label="Fastest Bonus"
          hint="0 turns it off."
          :error="errors.fastestBonus"
          inputmode="numeric"
          autocomplete="off"
        />
        <TextField
          v-model="form.timerSeconds"
          label="Timer (seconds)"
          :hint="`${String(MIN_TIMER_SECONDS)} to ${String(MAX_TIMER_SECONDS)}.`"
          :error="errors.timerSeconds"
          inputmode="numeric"
          autocomplete="off"
        />
      </div>
      <label class="flex cursor-pointer items-start gap-3">
        <input v-model="form.evilMode" type="checkbox" class="mt-1 size-5 accent-accent" />
        <span>
          <span class="font-semibold">😈 Evil Mode</span>
          <span class="block text-sm text-fg-muted">Wrong answers lose the Points.</span>
        </span>
      </label>
    </fieldset>

    <p v-if="errors.form ?? serverError" role="alert" class="font-medium text-danger">
      {{ errors.form ?? serverError }}
    </p>

    <div class="action-bar">
      <BaseButton type="submit" size="lg" :disabled="pending">
        <LoadingTiles v-if="pending" small />{{ pending ? 'Sending…' : 'Send question' }}
      </BaseButton>
      <BaseButton variant="ghost" size="lg" :disabled="pending" @click="emit('discard')">
        Clear
      </BaseButton>
    </div>
  </form>
</template>
