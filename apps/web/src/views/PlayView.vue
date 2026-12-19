<script setup lang="ts">
import { computed, onMounted, provide, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import LeaderboardTable from '@/components/game/LeaderboardTable.vue';
import WinnersPodium from '@/components/game/WinnersPodium.vue';
import ConnectionBanner from '@/components/lobby/ConnectionBanner.vue';
import HowToPlay from '@/components/lobby/HowToPlay.vue';
import TeamList from '@/components/lobby/TeamList.vue';
import WaitingScene from '@/components/lobby/WaitingScene.vue';
import PlayMenu from '@/components/team/PlayMenu.vue';
import ScoreHeader from '@/components/team/ScoreHeader.vue';
import TeamQuestion from '@/components/team/TeamQuestion.vue';
import TeamRevealCard from '@/components/team/TeamRevealCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import PageShell from '@/components/ui/PageShell.vue';
import { useWakeLock } from '@/composables/use-wake-lock.ts';
import { useCountdown } from '@/composables/use-countdown.ts';
import { buzz } from '@/lib/haptics.ts';
import { teamOrderKey } from '@/lib/hues.ts';
import { errorMessage } from '@/lib/error-messages.ts';
import { play } from '@/lib/sounds.ts';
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

useWakeLock();
provide(
  teamOrderKey,
  computed(() => session.lobby?.teams.map((team) => team.name) ?? []),
);

const title = computed(() => {
  if (resuming.value) return 'Rejoining…';
  if (session.removed) return 'You’re out of the game';
  if (session.ended) return 'Game over';
  if (session.lobby && state.value) return undefined; // The app bar shows the Team instead.
  return error.value ? 'Couldn’t rejoin' : 'Quick Quiz';
});

watch(
  () => question.value?.reveal,
  (reveal, before) => {
    if (!reveal || before || reveal.outcome === 'no-answer') return;
    buzz(reveal.outcome);
    play(reveal.outcome);
  },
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
  buzz('tap');
  play('tap');
  answerError.value = undefined;
  const res = await session.answer(value);
  answering.value = false;
  if (res.ok) play('lock');
  else answerError.value = errorMessage(res.error);
}

async function leave() {
  session.leave();
  await router.push({ name: 'join' });
}
</script>

<template>
  <PageShell stage :title="title">
    <template v-if="session.lobby && state && !title" #bar>
      <ScoreHeader :name="state.you.name" :score="state.you.score" :rank="state.you.rank" />
      <PlayMenu @leave="leave" />
    </template>
    <ConnectionBanner :connection="session.connection" />

    <p v-if="resuming" role="status" class="text-fg-muted">Rejoining your game…</p>

    <template v-else-if="session.removed">
      <p role="status" class="text-lg text-fg-muted">
        The Host removed your team. You can join again with the Game Code.
      </p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
    </template>

    <template v-else-if="session.ended">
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
      <WaitingScene
        v-else
        :name="state.you.name"
        :heading="question ? undefined : 'You’re in!'"
        :note="
          question?.status === 'cancelled'
            ? 'The Host cancelled that question. Nobody scored.'
            : undefined
        "
        :message="question ? 'Waiting for the next question…' : 'Waiting for the Host to start…'"
      />

      <TeamList v-if="!question" :teams="session.lobby.teams" :highlight-team-id="session.teamId" />
      <HowToPlay v-if="!question" />
    </template>

    <template v-else-if="error">
      <p role="alert" class="font-medium text-danger">{{ error }}</p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
    </template>
  </PageShell>
</template>
