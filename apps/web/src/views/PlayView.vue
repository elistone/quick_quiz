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
import LoadingScene from '@/components/ui/LoadingScene.vue';
import PageShell from '@/components/ui/PageShell.vue';
import { useWakeLock } from '@/composables/use-wake-lock.ts';
import { useScoresBefore } from '@/composables/use-scores-before.ts';
import { useScene } from '@/composables/use-scene.ts';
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

// What's on screen: the session's latest, except while one scene moves to the next.
const shown = useScene({
  source: () => ({
    lobby: session.lobby,
    state: session.teamState,
    ended: session.ended,
    removed: session.removed,
    resuming: resuming.value,
    error: error.value,
  }),
  scene: (now) => {
    if (now.resuming) return 'resuming';
    if (now.removed) return 'removed';
    if (now.ended) return 'ended';
    if (!now.lobby || !now.state) return now.error ? 'error' : undefined;
    if (now.state.leaderboard) return 'board';
    const current = now.state.question;
    if (current?.reveal) return 'reveal';
    if (current?.status === 'open' || current?.status === 'closed') {
      return `${current.yourAnswer === null ? 'pad' : 'locked'}:${String(current.number)}`;
    }
    return 'waiting';
  },
  moveFor: (from = '', to) => {
    // Taps don't land during a move, so a Question to answer is there at once.
    if (to.startsWith('pad')) return undefined;
    if (to.startsWith('locked') && from.startsWith('pad')) return 'grow';
    if (to === 'reveal' && from !== 'board') return 'reveal';
    if (to === 'board' || to === 'ended') return 'up';
    return from === 'board' ? 'down' : 'forward';
  },
});

const lobby = computed(() => shown.value.lobby);
const state = computed(() => shown.value.state);
const question = computed(() => state.value?.question);
const scoresBefore = useScoresBefore(() => state.value?.leaderboard ?? undefined);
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

/** The backdrop drifts as the Game goes from waiting to answering to results. */
const pose = computed(() => {
  if (inPlay.value) return 1;
  return question.value || shown.value.ended ? 2 : 0;
});

const title = computed(() => {
  if (shown.value.resuming) return 'Rejoining…';
  if (shown.value.removed) return 'You’re out of the game';
  if (shown.value.ended) return 'Game over';
  if (lobby.value && state.value) return undefined; // The app bar shows the Team instead.
  return shown.value.error ? 'Couldn’t rejoin' : 'Quick Quiz';
});

watch(
  () => question.value?.reveal,
  (reveal, before) => {
    if (!reveal || before) return;
    if (reveal.outcome === 'no-answer') {
      play('missed');
      return;
    }
    buzz(reveal.outcome);
    play(reveal.youWereFastest ? 'fastest' : reveal.outcome);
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
  // The pad can still be up for a frame after the answer is in.
  if (session.teamState?.question?.yourAnswer != null) return;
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
  <PageShell stage :pose="pose" :title="title">
    <template v-if="lobby && state && !title" #bar>
      <ScoreHeader :name="state.you.name" :score="state.you.score" :rank="state.you.rank" />
      <PlayMenu @leave="leave" />
    </template>
    <ConnectionBanner :connection="session.connection" />

    <LoadingScene v-if="shown.resuming" message="Rejoining your game…" />

    <template v-else-if="shown.removed">
      <p role="status" class="text-lg text-fg-muted">
        The Host removed your team. You can join again with the Game Code.
      </p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
    </template>

    <template v-else-if="shown.ended">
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

    <template v-else-if="lobby && state">
      <h1 class="sr-only">Playing as {{ state.you.name }}</h1>
      <LeaderboardTable
        v-if="state.leaderboard"
        :entries="state.leaderboard"
        :scores-before="scoresBefore"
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

      <TeamList v-if="!question" :teams="lobby.teams" :highlight-team-id="session.teamId" />
      <HowToPlay v-if="!question" />
    </template>

    <template v-else-if="shown.error">
      <p role="alert" class="font-medium text-danger">{{ shown.error }}</p>
      <BaseButton as-child size="lg" block>
        <RouterLink to="/join">Join a game</RouterLink>
      </BaseButton>
    </template>
  </PageShell>
</template>
