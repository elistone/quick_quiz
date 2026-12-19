<script setup lang="ts">
import { Dices } from '@lucide/vue';
import {
  type JoinGameRequest,
  GAME_CODE_LENGTH,
  TEAM_NAME_MAX_LENGTH,
  isValidGameCode,
  isValidTeamName,
  normalizeGameCode,
  normalizeTeamName,
} from '@quick-quiz/game';
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue';
import { buzz } from '@/lib/haptics.ts';
import { optionHue, teamInitials } from '@/lib/hues.ts';
import { play } from '@/lib/sounds.ts';
import { teamNameIdea } from '@/lib/team-name-ideas.ts';
import BaseButton from '../ui/BaseButton.vue';
import LoadingTiles from '../ui/LoadingTiles.vue';
import CodeKeypad from './CodeKeypad.vue';
import type { JoinServerError, JoinStep } from './join-types.ts';

const {
  initialGameCode = '',
  pending,
  serverError,
} = defineProps<{
  /** From a join link: a valid one goes straight to the Team name. */
  initialGameCode?: string;
  /** True while the server is answering; disables joining. */
  pending?: boolean;
  /** Why the server refused the last attempt. */
  serverError?: JoinServerError | undefined;
}>();

const emit = defineEmits<{ join: [request: JoinGameRequest] }>();

/** Which screen is showing, so the app bar's Back button can step back too. */
const step = defineModel<JoinStep>('step', { default: 'code' });

const id = useId();
const gameCode = ref(normalizeGameCode(initialGameCode).slice(0, GAME_CODE_LENGTH));
const teamName = ref('');
const codeInput = ref<HTMLInputElement>();
const nameInput = ref<HTMLInputElement>();

const error = ref<string>();
const slots = computed(() =>
  Array.from({ length: GAME_CODE_LENGTH }, (_, i) => gameCode.value.charAt(i)),
);
const full = computed(() => gameCode.value.length === GAME_CODE_LENGTH);
const preview = computed(() => (teamName.value.trim() ? teamInitials(teamName.value) : '?'));

if (isValidGameCode(gameCode.value)) step.value = 'name';

// A refusal shows on the screen it's about: a wrong code goes back to the code.
watch(
  () => serverError,
  (refused) => {
    error.value = refused?.message;
    if (refused?.field === 'gameCode') step.value = 'code';
  },
  { immediate: true },
);

// Steps slide in from the side they're on; the first one just rises.
const stepped = ref(false);
const arrival = computed(() => {
  if (!stepped.value) return 'animate-rise';
  return step.value === 'name' ? 'animate-from-right' : 'animate-from-left';
});

const focusStep = () => (step.value === 'code' ? codeInput : nameInput).value?.focus();
watch(step, () => {
  stepped.value = true;
  void nextTick(focusStep);
});
onMounted(focusStep);

function setCode(value: string) {
  const before = gameCode.value;
  gameCode.value = normalizeGameCode(value)
    .replace(/[^A-Z]/g, '')
    .slice(0, GAME_CODE_LENGTH);
  // Keep the field in step when it held something a code can't have.
  if (codeInput.value) codeInput.value.value = gameCode.value;
  error.value = undefined;
  if (full.value && gameCode.value !== before) confirmCode();
}

function press(letter: string) {
  buzz('tap');
  play('tap');
  setCode(gameCode.value + letter);
}

function confirmCode() {
  if (!isValidGameCode(gameCode.value)) {
    error.value = `Enter the ${String(GAME_CODE_LENGTH)}-letter code shown on the Host’s screen.`;
    return;
  }
  error.value = undefined;
  step.value = 'name';
}

function surprise() {
  buzz('tap');
  play('tap');
  teamName.value = teamNameIdea(teamName.value);
  error.value = undefined;
}

function submit() {
  if (step.value === 'code') {
    confirmCode();
    return;
  }
  const name = normalizeTeamName(teamName.value);
  if (!isValidTeamName(name)) {
    error.value = `Pick a team name of 1 to ${String(TEAM_NAME_MAX_LENGTH)} characters, without hidden symbols.`;
    return;
  }
  error.value = undefined;
  emit('join', { gameCode: gameCode.value, teamName: name });
}
</script>

<template>
  <form class="flex flex-1 flex-col gap-6" novalidate @submit.prevent="submit">
    <div
      v-if="step === 'code'"
      key="code"
      class="flex flex-1 flex-col justify-center gap-5 text-center"
      :class="arrival"
    >
      <label :for="`${id}-code`" class="text-3xl font-display font-black">Game Code</label>
      <div class="relative mx-auto" :class="error ? 'animate-shake' : ''">
        <!-- The real field, over the tiles. inputmode=none: our keypad, not the phone's keyboard. -->
        <input
          :id="`${id}-code`"
          ref="codeInput"
          :value="gameCode"
          inputmode="none"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          :maxlength="GAME_CODE_LENGTH + 2"
          :aria-invalid="error ? true : undefined"
          :aria-describedby="error ? `${id}-code-error` : `${id}-code-hint`"
          class="peer absolute inset-0 z-10 w-full cursor-pointer opacity-0"
          @input="setCode(($event.target as HTMLInputElement).value)"
        />
        <div
          class="flex gap-3 rounded-3xl peer-focus-visible:outline-3 peer-focus-visible:outline-offset-8 peer-focus-visible:outline-focus"
          aria-hidden="true"
        >
          <span
            v-for="(letter, index) in slots"
            :key="`${String(index)}${letter}`"
            class="flex size-18 items-center justify-center rounded-2xl text-5xl font-display font-black"
            :class="
              letter
                ? [optionHue(index), 'chunky animate-pop text-on-hue']
                : index === gameCode.length
                  ? 'border-4 border-highlight'
                  : 'border-4 border-border'
            "
            >{{ letter }}</span
          >
        </div>
      </div>
      <p v-if="error" :id="`${id}-code-error`" role="alert" class="font-bold text-danger">
        {{ error }}
      </p>
      <p v-else :id="`${id}-code-hint`" class="text-fg-muted">
        It’s on the big screen. Four letters and you’re on to the next step.
      </p>
    </div>

    <div
      v-else
      key="name"
      class="flex flex-1 flex-col items-center justify-center gap-5 text-center"
      :class="arrival"
    >
      <span
        :key="preview"
        data-part="badge"
        class="chunky flex size-28 animate-pop items-center justify-center rounded-4xl bg-highlight text-5xl font-display font-black text-on-highlight"
        aria-hidden="true"
        >{{ preview }}</span
      >
      <label :for="`${id}-name`" class="text-3xl font-display font-black">Team name</label>
      <input
        :id="`${id}-name`"
        ref="nameInput"
        v-model="teamName"
        autocomplete="off"
        enterkeyhint="go"
        :maxlength="TEAM_NAME_MAX_LENGTH * 4"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? `${id}-name-error` : undefined"
        class="w-full rounded-2xl border-b-4 bg-surface px-4 py-4 text-center text-2xl font-display font-extrabold text-fg"
        :class="error ? 'animate-shake border-danger' : 'border-highlight'"
        @input="error = undefined"
      />
      <p v-if="error" :id="`${id}-name-error`" role="alert" class="font-bold text-danger">
        {{ error }}
      </p>
      <BaseButton variant="ghost" @click="surprise">
        <Dices class="size-6" aria-hidden="true" />Surprise me
      </BaseButton>
    </div>

    <CodeKeypad
      v-if="step === 'code'"
      class="animate-rise"
      :full="full"
      :empty="gameCode === ''"
      @press="press"
      @delete="setCode(gameCode.slice(0, -1))"
    />
    <BaseButton v-else type="submit" size="xl" block :disabled="pending">
      <LoadingTiles v-if="pending" small />{{ pending ? 'Joining…' : 'Join game' }}
    </BaseButton>
  </form>
</template>
