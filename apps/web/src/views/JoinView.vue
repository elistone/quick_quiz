<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import JoinGameForm, { type JoinGameRequest } from '@/components/join/JoinGameForm.vue';
import PageShell from '@/components/ui/PageShell.vue';

const route = useRoute();
const initialGameCode = computed(() =>
  typeof route.params['gameCode'] === 'string' ? route.params['gameCode'] : '',
);

function join(request: JoinGameRequest) {
  // Wired to the game server in feat/game-lobby.
  console.info('join requested', request);
}
</script>

<template>
  <PageShell>
    <h1 class="text-3xl font-extrabold tracking-tight">Join a game</h1>
    <JoinGameForm :initial-game-code="initialGameCode" @join="join" />
  </PageShell>
</template>
