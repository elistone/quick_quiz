<script setup lang="ts">
import type { ErrorCode, JoinGameRequest } from '@quick-quiz/game';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import JoinGameForm from '@/components/join/JoinGameForm.vue';
import type { JoinServerError, JoinStep } from '@/components/join/join-types.ts';
import PageShell from '@/components/ui/PageShell.vue';
import { errorMessage, type ClientErrorCode } from '@/lib/error-messages.ts';
import { useTeamSession } from '@/stores/game-session.ts';

const route = useRoute();
const router = useRouter();
const session = useTeamSession();
const step = ref<JoinStep>('code');
const pending = ref(false);
const serverError = ref<JoinServerError>();

const initialGameCode = computed(() =>
  typeof route.params['gameCode'] === 'string' ? route.params['gameCode'] : '',
);

const gameCodeErrors: ClientErrorCode[] = [
  'invalid-game-code',
  'game-not-found',
  'game-ended',
  'game-full',
];
const teamNameErrors: ErrorCode[] = ['name-taken', 'invalid-team-name'];

function fieldFor(code: ClientErrorCode): JoinServerError['field'] {
  if (gameCodeErrors.includes(code)) return 'gameCode';
  if ((teamNameErrors as ClientErrorCode[]).includes(code)) return 'teamName';
  return 'form';
}

const toCode = () => {
  step.value = 'code';
};

onMounted(() => {
  // Already in a game on this phone: go straight back to it.
  if (session.hasSavedSession) void router.replace({ name: 'play' });
});

async function join(request: JoinGameRequest) {
  pending.value = true;
  const res = await session.joinGame(request);
  pending.value = false;
  if (res.ok) {
    await router.push({ name: 'play' });
    return;
  }
  serverError.value = { field: fieldFor(res.error), message: errorMessage(res.error) };
}
</script>

<template>
  <PageShell stage title="Join a game" :back="step === 'name' ? toCode : true">
    <JoinGameForm
      v-model:step="step"
      :initial-game-code="initialGameCode"
      :pending="pending"
      :server-error="serverError"
      @join="join"
    />
  </PageShell>
</template>
