<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import LeaderboardTable from '@/components/game/LeaderboardTable.vue';
import WinnersPodium from '@/components/game/WinnersPodium.vue';
import ConnectionBanner from '@/components/lobby/ConnectionBanner.vue';
import HowToPlay from '@/components/lobby/HowToPlay.vue';
import TeamList from '@/components/lobby/TeamList.vue';
import ScoreHeader from '@/components/team/ScoreHeader.vue';
import TeamQuestion from '@/components/team/TeamQuestion.vue';
import TeamRevealCard from '@/components/team/TeamRevealCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import PageShell from '@/components/ui/PageShell.vue';
import { useCountdown } from '@/composables/use-countdown.ts';
import { errorMessage } from '@/lib/error-messages.ts';
import { useTeamSession } from '@/stores/game-session.ts';

const router = useRouter();
const session = useTeamSession();
const error = ref<string>();
const resuming = ref(false);

const state = computed(() => session.teamState);
const question = computed(() => state.value?.question);
const inPlay = computed(
  () => question.value?.status === 'open' || question.value?.status === 'closed',
);
const msLeft = useCountdown(
  () => (question.value?.status === 'open' ? question.value.closesAt : undefined),
  () => session.serverClockOffset,
);

const answering = ref(false);
const answerError = ref<string>();
watch(
  () => question.value?.number,
  () => {
    answerError.value = undefined;
  },
);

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

async function answer(value: string) {
  answering.value = true;
  answerError.value = undefined;
  const res = await session.answer(value);
  answering.value = false;
  if (!res.ok) answerError.value = errorMessage(res.error);
}

async function leave() {
  session.leave();
  await router.push({ name: 'join' });
}
</script>

<template>
  <PageShell>
    <ConnectionBanner :connection="session.connection" />

    <p v-if="resuming" role="status" class="text-fg-muted">Rejoining your game…</p>

    <template v-else-if="session.removed">
      <h1 class="text-4xl font-black tracking-tight">You’re out of the game</h1>
      <p role="status" class="text-lg text-fg-muted">
        The Host removed your team. You can join again with the Game Code.
      </p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
    </template>

    <template v-else-if="session.ended">
      <h1 class="text-4xl font-black tracking-tight">Game over</h1>
      <WinnersPodium v-if="state?.leaderboard" :entries="state.leaderboard" />
      <LeaderboardTable
        v-if="state?.leaderboard"
        heading="Final leaderboard"
        :entries="state.leaderboard"
        :highlight-team-id="state.you.id"
      />
      <p v-else class="text-lg text-fg-muted">The Host has ended the game. Thanks for playing!</p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join another game</RouterLink>
      </BaseButton>
    </template>

    <template v-else-if="session.lobby && state">
      <h1 class="sr-only">Playing as {{ state.you.name }}</h1>
      <ScoreHeader :name="state.you.name" :score="state.you.score" :rank="state.you.rank" />

      <LeaderboardTable
        v-if="state.leaderboard"
        :entries="state.leaderboard"
        :highlight-team-id="state.you.id"
      />
      <TeamQuestion
        v-else-if="question && inPlay"
        :key="question.number"
        :question="question"
        :ms-left="msLeft"
        :pending="answering"
        :error="answerError"
        @answer="answer"
      />
      <TeamRevealCard
        v-else-if="question?.reveal"
        :key="`reveal-${String(question.number)}`"
        :question="question"
        :reveal="question.reveal"
      />
      <div
        v-else
        class="flex flex-col gap-2 rounded-3xl bg-highlight p-6 text-center text-on-highlight"
      >
        <p v-if="question?.status === 'cancelled'">
          The Host cancelled that question. Nobody scored.
        </p>
        <p class="text-xl font-extrabold" role="status">
          {{ question ? 'Waiting for the next question…' : 'Waiting for the Host to start…' }}
        </p>
      </div>

      <HowToPlay v-if="!question" />
      <TeamList v-if="!question" :teams="session.lobby.teams" :highlight-team-id="session.teamId" />
      <ConfirmDialog
        title="Leave this game?"
        description="Your team keeps its name and score. To come back, join from this phone with the same team name."
        confirm-label="Leave game"
        cancel-label="Keep playing"
        @confirm="leave"
      >
        <template #trigger>
          <BaseButton variant="ghost">Leave game</BaseButton>
        </template>
      </ConfirmDialog>
    </template>

    <template v-else-if="error">
      <h1 class="text-4xl font-black tracking-tight">Couldn't rejoin</h1>
      <p role="alert" class="font-medium text-danger">{{ error }}</p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
    </template>
  </PageShell>
</template>
