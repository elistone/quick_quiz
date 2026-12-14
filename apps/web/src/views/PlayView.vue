<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import ConnectionBanner from '@/components/lobby/ConnectionBanner.vue';
import TeamList from '@/components/lobby/TeamList.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import PageShell from '@/components/ui/PageShell.vue';
import { errorMessage } from '@/lib/error-messages.ts';
import { useTeamSession } from '@/stores/game-session.ts';

const router = useRouter();
const session = useTeamSession();
const error = ref<string>();
const resuming = ref(false);

onMounted(async () => {
  if (session.lobby) return;
  if (!session.hasSavedSession) {
    await router.replace({ name: 'join' });
    return;
  }
  resuming.value = true;
  const res = await session.resume();
  resuming.value = false;
  if (!res.ok) error.value = errorMessage(res.error);
});

async function leave() {
  session.leave();
  await router.push({ name: 'join' });
}
</script>

<template>
  <PageShell>
    <ConnectionBanner :connection="session.connection" />

    <p v-if="resuming" role="status" class="text-fg-muted">Rejoining your game…</p>

    <template v-else-if="session.ended">
      <h1 class="text-3xl font-extrabold tracking-tight">Game over</h1>
      <p class="text-lg text-fg-muted">The Host has ended the game. Thanks for playing!</p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join another game</RouterLink>
      </BaseButton>
    </template>

    <template v-else-if="session.lobby && session.me">
      <div class="flex flex-col gap-2 rounded-3xl bg-surface p-6 text-center">
        <p class="text-fg-muted">You're in as</p>
        <h1 class="text-3xl font-extrabold tracking-tight break-words" data-testid="team-name">
          {{ session.me.name }}
        </h1>
        <p class="text-lg" role="status">Waiting for the Host to start…</p>
      </div>
      <TeamList :teams="session.lobby.teams" :highlight-team-id="session.teamId" />
      <BaseButton variant="ghost" @click="leave">Leave game</BaseButton>
    </template>

    <template v-else-if="error">
      <h1 class="text-3xl font-extrabold tracking-tight">Couldn't rejoin</h1>
      <p role="alert" class="font-medium text-danger">{{ error }}</p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
    </template>
  </PageShell>
</template>
