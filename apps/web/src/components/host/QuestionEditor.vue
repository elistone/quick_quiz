<script setup lang="ts">
import { CaseUpper, Check, Hash, ListChecks, Plus, SlidersHorizontal, X } from '@lucide/vue';
import {
  MAX_ANSWER_TEXT_LENGTH,
  MAX_NUMBER_DIGITS,
  MAX_OPTION_LENGTH,
  MAX_OPTIONS,
  MAX_QUESTION_TEXT_LENGTH,
  MIN_OPTIONS,
  OPTION_LETTERS,
  firstLetter,
  type AnswerType,
  type OpenQuestionRequest,
} from '@quick-quiz/game';
import { computed, reactive, ref, useId, watch, type Component } from 'vue';
import {
  checkDraft,
  copyDraft,
  settingsErrors,
  type DraftErrors,
  type DraftSettings,
  type QuestionDraft,
} from '@/lib/question-draft.ts';
import { optionHue } from '@/lib/hues.ts';
import BaseButton from '../ui/BaseButton.vue';
import LoadingTiles from '../ui/LoadingTiles.vue';
import TextField from '../ui/TextField.vue';

const { draft, settings, hideAnswers, blocked, pending, serverError } = defineProps<{
  /** Read once: remount the editor (with a new `key`) to start another Draft. */
  draft: QuestionDraft;
  /** Set in the Settings panel; these win over the Draft's own. */
  settings: DraftSettings;
  /** The room can see this screen, so the answer shows as dots while it's typed. */
  hideAnswers?: boolean;
  /** Why this can't be sent yet, such as another Question being in play. */
  blocked?: string | undefined;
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
  openSettings: [];
}>();

const form = reactive(copyDraft(draft));
const errors = ref<DraftErrors>({});
const attempted = ref(false);
const masked = computed(() => (hideAnswers ? 'mask-answer' : ''));
const full = computed<QuestionDraft>(() => ({ ...copyDraft(form), ...settings }));
const settingsWrong = computed(() => Object.keys(settingsErrors(settings)).length > 0);
const id = useId();

const answerTypes: { value: AnswerType; label: string; icon: Component }[] = [
  { value: 'letters', label: 'Letters', icon: CaseUpper },
  { value: 'multiple', label: 'Multiple choice', icon: ListChecks },
  { value: 'numbers', label: 'Numbers', icon: Hash },
];

watch(full, (now) => {
  emit('change', now);
  if (attempted.value) {
    const result = checkDraft(now);
    errors.value = result.ok ? {} : result.errors;
  }
});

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
  if (blocked) return;
  attempted.value = true;
  const result = checkDraft(full.value);
  if (!result.ok) {
    errors.value = result.errors;
    if (settingsWrong.value) emit('openSettings');
    return;
  }
  errors.value = {};
  emit('send', result.request);
}
</script>

<template>
  <form
    class="@container flex flex-col gap-5 rounded-3xl bg-surface p-5"
    novalidate
    :aria-labelledby="`${id}-heading`"
    @submit.prevent="send"
  >
    <h2 :id="`${id}-heading`" class="text-xl font-display font-extrabold">Next question</h2>
    <slot name="quiz" />

    <fieldset>
      <legend class="mb-2 font-bold">Answer type</legend>
      <div class="grid grid-cols-3 gap-2">
        <label
          v-for="type in answerTypes"
          :key="type.value"
          class="flex min-h-14 cursor-pointer flex-col items-center justify-center gap-x-2 rounded-2xl border-2 px-2 py-2 text-center leading-tight font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus @lg:flex-row"
          :class="
            form.answerType === type.value
              ? 'border-accent bg-surface-sunken'
              : 'border-border hover:border-border-strong'
          "
        >
          <input v-model="form.answerType" type="radio" :value="type.value" class="sr-only" />
          <component :is="type.icon" class="size-6 shrink-0" aria-hidden="true" />
          {{ type.label }}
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

    <div v-if="form.answerType === 'letters'" class="grid gap-4 @md:grid-cols-[1fr_9rem]">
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
      <legend class="mb-2 font-bold">Options, with the correct one ticked</legend>
      <div
        v-for="(option, index) in form.options"
        :key="index"
        class="grid grid-cols-[auto_1fr_auto_auto] items-start gap-2"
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
          label-hidden
          class="w-full min-w-0"
          :error="errors.options && !option.trim() ? 'Needs text' : undefined"
          :maxlength="MAX_OPTION_LENGTH"
          autocomplete="off"
          @update:model-value="(value: string) => (form.options[index] = value)"
        />
        <label
          class="flex size-12 cursor-pointer items-center justify-center rounded-xl border-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
          :class="
            !hideAnswers && form.correctOption === index
              ? 'border-correct bg-correct text-on-hue'
              : 'border-border-strong'
          "
          :title="`Option ${OPTION_LETTERS[index] ?? ''} is correct`"
        >
          <input
            v-model="form.correctOption"
            type="radio"
            :name="`${id}-correct`"
            :value="index"
            class="sr-only"
          />
          <!-- Hidden from the room, every option looks the same. -->
          <Check
            class="size-6"
            :class="!hideAnswers && form.correctOption === index ? '' : 'opacity-30'"
            stroke-width="3"
            aria-hidden="true"
          />
          <span class="sr-only">Correct answer: option {{ OPTION_LETTERS[index] }}</span>
        </label>
        <BaseButton
          variant="ghost"
          class="min-h-12 px-2.5"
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

    <div class="flex items-center gap-2 rounded-2xl bg-surface-sunken p-2 pl-3">
      <ul class="flex flex-1 flex-wrap gap-x-3 text-sm font-semibold" aria-label="Settings in use">
        <li>{{ settings.points || '?' }} points</li>
        <li>
          {{ settings.fastestBonus === '0' ? 'No' : `+${settings.fastestBonus || '?'}` }} Fastest
          Bonus
        </li>
        <li>{{ settings.timerSeconds || '?' }} seconds</li>
        <li v-if="settings.evilMode" class="rounded-full bg-wrong px-2 text-on-hue">
          😈 Evil Mode
        </li>
      </ul>
      <BaseButton variant="ghost" size="sm" @click="emit('openSettings')">
        <SlidersHorizontal class="size-4" aria-hidden="true" />Change
        <span class="sr-only">settings</span>
      </BaseButton>
    </div>
    <p v-if="settingsWrong" role="alert" class="text-sm font-medium text-danger">
      One of these needs fixing in Settings.
    </p>

    <p v-if="errors.form ?? serverError" role="alert" class="font-medium text-danger">
      {{ errors.form ?? serverError }}
    </p>

    <div class="action-bar">
      <p v-if="blocked" class="w-full text-sm text-fg-muted">{{ blocked }}</p>
      <BaseButton type="submit" size="lg" :disabled="pending || blocked !== undefined">
        <LoadingTiles v-if="pending" small />{{ pending ? 'Sending…' : 'Send question' }}
      </BaseButton>
      <BaseButton variant="ghost" size="lg" :disabled="pending" @click="emit('discard')">
        Clear
      </BaseButton>
    </div>
  </form>
</template>
