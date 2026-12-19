<script setup lang="ts">
import {
  type JoinGameRequest,
  GAME_CODE_LENGTH,
  TEAM_NAME_MAX_LENGTH,
  isValidGameCode,
  isValidTeamName,
  normalizeGameCode,
  normalizeTeamName,
} from '@quick-quiz/game';
import { computed, ref, watch } from 'vue';
import BaseButton from '../ui/BaseButton.vue';
import TextField from '../ui/TextField.vue';
import type { JoinServerError } from './join-types.ts';

const {
  initialGameCode = '',
  pending,
  serverError,
} = defineProps<{
  initialGameCode?: string;
  /** True while the server is answering; disables the form. */
  pending?: boolean;
  /** Why the server refused the last attempt. */
  serverError?: JoinServerError | undefined;
}>();

const emit = defineEmits<{ join: [request: JoinGameRequest] }>();

const gameCode = ref(initialGameCode);
const teamName = ref('');
const gameCodeError = ref<string>();
const teamNameError = ref<string>();

// Server errors show on the field they belong to until the next attempt.
const dismissedServerError = ref(false);
watch(
  () => serverError,
  () => {
    dismissedServerError.value = false;
  },
);
const activeServerError = computed(() => (dismissedServerError.value ? undefined : serverError));
const shownGameCodeError = computed(
  () =>
    gameCodeError.value ??
    (activeServerError.value?.field === 'gameCode' ? activeServerError.value.message : undefined),
);
const shownTeamNameError = computed(
  () =>
    teamNameError.value ??
    (activeServerError.value?.field === 'teamName' ? activeServerError.value.message : undefined),
);
const formError = computed(() =>
  activeServerError.value?.field === 'form' ? activeServerError.value.message : undefined,
);

function submit() {
  dismissedServerError.value = true;
  const code = normalizeGameCode(gameCode.value);
  const name = normalizeTeamName(teamName.value);

  gameCodeError.value = isValidGameCode(code)
    ? undefined
    : `Enter the ${String(GAME_CODE_LENGTH)}-letter code shown on the Host's screen.`;
  teamNameError.value = isValidTeamName(name)
    ? undefined
    : `Pick a team name of 1 to ${String(TEAM_NAME_MAX_LENGTH)} characters, without hidden symbols.`;

  if (gameCodeError.value || teamNameError.value) return;
  emit('join', { gameCode: code, teamName: name });
}
</script>

<template>
  <form class="flex flex-col gap-5 rounded-3xl bg-surface p-5" novalidate @submit.prevent="submit">
    <TextField
      v-model="gameCode"
      label="Game Code"
      :error="shownGameCodeError"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      :maxlength="GAME_CODE_LENGTH + 2"
      class="min-h-18 text-center text-4xl font-black tracking-[0.3em] uppercase"
    />
    <TextField
      v-model="teamName"
      label="Team name"
      class="font-bold"
      hint="This is how you'll appear on the leaderboard."
      :error="shownTeamNameError"
      autocomplete="off"
      :maxlength="TEAM_NAME_MAX_LENGTH * 4"
    />
    <p v-if="formError" role="alert" class="font-medium text-danger">{{ formError }}</p>
    <BaseButton type="submit" size="lg" block :disabled="pending">
      {{ pending ? 'Joining…' : 'Join game' }}
    </BaseButton>
  </form>
</template>
