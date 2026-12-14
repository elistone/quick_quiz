<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import ConnectionBanner from '@/components/lobby/ConnectionBanner.vue';
import GameCodeDisplay from '@/components/lobby/GameCodeDisplay.vue';
import TeamList from '@/components/lobby/TeamList.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import PageShell from '@/components/ui/PageShell.vue';
import { errorMessage } from '@/lib/error-messages.ts';
import { useHostSession } from '@/stores/game-session.ts';

const session = useHostSession();
const busy = ref(false);
const error = ref<string>();
const resuming = ref(session.hasSavedSession);

const joinUrl = computed(() =>
  session.lobby ? `${window.location.origin}/join/${session.lobby.gameCode}` : '',
);
const live = computed(() => session.lobby?.status === 'lobby');

onMounted(async () => {
  if (!session.hasSavedSession || session.lobby) {
    resuming.value = false;
    return;
  }
  const res = await session.resume();
  if (!res.ok) {
    // A finished or forgotten game just means "start a new one"; anything else is worth saying.
    const gone = ['game-not-found', 'game-ended', 'not-authorized'].includes(res.error);
    error.value = gone ? 'Your previous game is no longer running.' : errorMessage(res.error);
  }
  resuming.value = false;
});

async function create() {
  busy.value = true;
  error.value = undefined;
  const res = await session.createGame();
  if (!res.ok) error.value = errorMessage(res.error);
  busy.value = false;
}

async function end() {
  const res = await session.endGame();
  if (!res.ok) error.value = errorMessage(res.error);
}

function startOver() {
  session.leave();
}
</script>

<template>
  <PageShell width="wide">
    <ConnectionBanner :connection="session.connection" />

    <p v-if="resuming" role="status" class="text-fg-muted">Reconnecting to your game…</p>

    <template v-else-if="session.lobby && live">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-3xl font-extrabold tracking-tight">Lobby</h1>
        <ConfirmDialog
          title="End this game?"
          description="Every team will be told the game is over, and nobody can rejoin it."
          confirm-label="End game"
          @confirm="end"
        >
          <template #trigger>
            <BaseButton variant="secondary">End game</BaseButton>
          </template>
        </ConfirmDialog>
      </div>
      <GameCodeDisplay :game-code="session.lobby.gameCode" :join-url="joinUrl" />
      <TeamList :teams="session.lobby.teams" />
    </template>

    <template v-else-if="session.lobby">
      <h1 class="text-3xl font-extrabold tracking-tight">Game over</h1>
      <p class="text-fg-muted">This game has ended. Thanks for hosting!</p>
      <div>
        <BaseButton size="lg" @click="startOver">Host another game</BaseButton>
      </div>
    </template>

    <template v-else>
      <h1 class="text-3xl font-extrabold tracking-tight">Host a game</h1>
      <p class="max-w-prose text-lg text-fg-muted">
        Create a game, put this screen where everyone can see it, and teams join from their phones
        with the Game Code.
      </p>
      <div>
        <BaseButton size="lg" :disabled="busy" @click="create">
          {{ busy ? 'Creating…' : 'Create a game' }}
        </BaseButton>
      </div>
    </template>

    <p v-if="error" role="alert" class="font-medium text-danger">{{ error }}</p>
  </PageShell>
</template>
