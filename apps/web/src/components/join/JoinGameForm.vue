<script setup lang="ts">
import {
  GAME_CODE_LENGTH,
  TEAM_NAME_MAX_LENGTH,
  isValidGameCode,
  isValidTeamName,
  normalizeGameCode,
  normalizeTeamName,
} from '@quick-quiz/game';
import { ref } from 'vue';
import BaseButton from '../ui/BaseButton.vue';
import TextField from '../ui/TextField.vue';

export interface JoinGameRequest {
  gameCode: string;
  teamName: string;
}

const { initialGameCode = '', pending } = defineProps<{
  initialGameCode?: string;
  /** True while the server is answering; disables the form. */
  pending?: boolean;
}>();

const emit = defineEmits<{ join: [request: JoinGameRequest] }>();

const gameCode = ref(initialGameCode);
const teamName = ref('');
const gameCodeError = ref<string>();
const teamNameError = ref<string>();

function submit() {
  const code = normalizeGameCode(gameCode.value);
  const name = normalizeTeamName(teamName.value);

  gameCodeError.value = isValidGameCode(code)
    ? undefined
    : `Enter the ${String(GAME_CODE_LENGTH)}-letter code shown on the Host's screen.`;
  teamNameError.value = isValidTeamName(name)
    ? undefined
    : `Pick a team name of 1 to ${String(TEAM_NAME_MAX_LENGTH)} characters.`;

  if (gameCodeError.value || teamNameError.value) return;
  emit('join', { gameCode: code, teamName: name });
}
</script>

<template>
  <form class="flex flex-col gap-5" novalidate @submit.prevent="submit">
    <TextField
      v-model="gameCode"
      label="Game Code"
      :error="gameCodeError"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      :maxlength="GAME_CODE_LENGTH + 2"
      class="uppercase tracking-[0.3em]"
    />
    <TextField
      v-model="teamName"
      label="Team name"
      hint="This is how you'll appear on the scoreboard."
      :error="teamNameError"
      autocomplete="off"
      :maxlength="TEAM_NAME_MAX_LENGTH * 4"
    />
    <BaseButton type="submit" size="lg" block :disabled="pending">
      {{ pending ? 'Joining…' : 'Join game' }}
    </BaseButton>
  </form>
</template>
