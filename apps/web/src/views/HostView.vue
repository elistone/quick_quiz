<script setup lang="ts">
import type { OpenQuestionRequest } from '@quick-quiz/game';
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue';
import LeaderboardTable from '@/components/game/LeaderboardTable.vue';
import WinnersPodium from '@/components/game/WinnersPodium.vue';
import HostTeamList from '@/components/host/HostTeamList.vue';
import QuestionEditor from '@/components/host/QuestionEditor.vue';
import QuestionPanel from '@/components/host/QuestionPanel.vue';
import QuizPanel from '@/components/host/QuizPanel.vue';
import ConnectionBanner from '@/components/lobby/ConnectionBanner.vue';
import GameCodeDisplay from '@/components/lobby/GameCodeDisplay.vue';
import ConfettiBurst from '@/components/team/ConfettiBurst.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import FullScreenButton from '@/components/ui/FullScreenButton.vue';
import LoadingScene from '@/components/ui/LoadingScene.vue';
import LoadingTiles from '@/components/ui/LoadingTiles.vue';
import MusicToggle from '@/components/ui/MusicToggle.vue';
import PageShell from '@/components/ui/PageShell.vue';
import SoundToggle from '@/components/ui/SoundToggle.vue';
import { useWakeLock } from '@/composables/use-wake-lock.ts';
import { useScoresBefore } from '@/composables/use-scores-before.ts';
import { useScene } from '@/composables/use-scene.ts';
import { useCountdown } from '@/composables/use-countdown.ts';
import { teamOrderKey } from '@/lib/hues.ts';
import { errorMessage, type ClientErrorCode } from '@/lib/error-messages.ts';
import {
  afterSending,
  clearSavedQuiz,
  draftFromQuiz,
  loadSavedQuiz,
  moveTo,
  saveQuiz,
  type LoadedQuiz,
} from '@/lib/loaded-quiz.ts';
import { newDraft, type QuestionDraft } from '@/lib/question-draft.ts';
import { clearDraft, loadDraft, saveDraft } from '@/lib/saved-draft.ts';
import { moveApplied } from '@/lib/move.ts';
import { play, setMusic } from '@/lib/sounds.ts';
import { useHostSession } from '@/stores/game-session.ts';

const session = useHostSession();
useWakeLock();
provide(
  teamOrderKey,
  computed(() => session.lobby?.teams.map((team) => team.name) ?? []),
);
const busy = ref(false);
const error = ref<string>();
const resuming = ref(session.hasSavedSession);

/** After a reveal or a cancel, the last Question stays up until the Host starts the next Draft. */
const editing = ref(false);

// What's on screen: the session's latest, except while one scene moves to the next.
const shown = useScene({
  source: () => ({
    lobby: session.lobby,
    state: session.hostState,
    resuming: resuming.value,
    editing: editing.value,
  }),
  scene: (now) => {
    if (now.resuming) return 'resuming';
    if (!now.lobby) return 'start';
    if (now.lobby.status !== 'lobby') return 'ended';
    if (!now.state) return undefined;
    if (now.state.leaderboardShown) return 'board';
    const current = now.state.question;
    if (!current) return 'lobby';
    const inPlay = current.status === 'open' || current.status === 'closed';
    return !inPlay && now.editing ? 'editor' : `question:${String(current.number)}`;
  },
  moveFor: (from, to) => {
    if (to === 'board' || to === 'ended') return 'up';
    if (from === 'board') return 'down';
    return to === 'start' ? 'back' : 'forward';
  },
});

const lobby = computed(() => shown.value.lobby);
const state = computed(() => shown.value.state);
const scoresBefore = useScoresBefore(() =>
  state.value?.leaderboardShown ? state.value.teams : undefined,
);
const gameCode = computed(() => lobby.value?.gameCode ?? state.value?.gameCode ?? '');
const joinUrl = computed(() =>
  gameCode.value ? `${window.location.origin}/join/${gameCode.value}` : '',
);
const live = computed(() => lobby.value?.status === 'lobby');
const question = computed(() => state.value?.question);
const inPlay = computed(
  () => question.value?.status === 'open' || question.value?.status === 'closed',
);

watch(
  () => question.value?.number,
  () => {
    editing.value = false;
  },
);
const showEditor = computed(() => !question.value || (!inPlay.value && shown.value.editing));

const msLeft = useCountdown(
  () => (question.value?.status === 'open' ? question.value.closesAt : undefined),
  () => session.serverClockOffset,
);

// The room hears the Game from this screen.
const JOIN_SCALE = [0, 2, 4, 7, 9, 12];
watch(
  () => session.lobby?.teams.length ?? 0,
  (count, before) => {
    // Each Team joins on a higher note, up a scale and round again.
    if (live.value && count > before) play('join', JOIN_SCALE[(count - 1) % JOIN_SCALE.length]);
  },
);
watch(
  () => question.value?.status,
  (status, before) => {
    if (status === 'open') play('open');
    else if (status === 'closed' && before === 'open') play('closed');
    else if (status === 'revealed' && before === 'closed') play('reveal');
  },
);
watch(
  () => live.value && question.value?.status === 'open',
  (thinking) => {
    setMusic(thinking);
  },
  { immediate: true },
);
onUnmounted(() => {
  setMusic(false);
});
watch(
  () => Math.ceil(msLeft.value / 1000),
  (seconds) => {
    if (seconds > 0 && seconds <= 5) play('tick', (5 - seconds) * 2);
  },
);
watch(
  () => lobby.value?.status,
  (status, before) => {
    if (status === 'ended' && before === 'lobby') play('podium');
  },
);
watch(
  () => live.value && state.value?.leaderboardShown,
  (shown) => {
    if (shown) play('whoosh');
  },
);

const heading = computed(() => {
  if (shown.value.resuming) return 'Reconnecting…';
  if (!lobby.value) return 'Host a game';
  if (!live.value) return 'Game over';
  if (state.value?.leaderboardShown) return 'Leaderboard';
  if (!question.value) return 'Lobby';
  if (showEditor.value) return 'Next question';
  return `Question ${String(question.value.number)}`;
});

// The Quiz: kept in this browser with the Draft, for this Game only.
const quiz = ref<LoadedQuiz>();
watch(
  gameCode,
  (code) => {
    quiz.value = code ? loadSavedQuiz(code) : undefined;
  },
  { immediate: true },
);

function setQuiz(next: LoadedQuiz) {
  quiz.value = next;
  saveQuiz(gameCode.value, next);
}

/** Loads a Quiz, or moves within it: either way the Draft becomes the Question it's at. */
function playFrom(next: LoadedQuiz) {
  setQuiz(next);
  clearDraft();
  draftKey.value += 1;
}

function removeQuiz() {
  quiz.value = undefined;
  clearSavedQuiz();
}

// The Draft: kept in this browser until it's sent, so a refresh doesn't lose it.
const draftKey = ref(0);
const draft = ref<QuestionDraft>();
watch(
  // The Host's state can arrive just after the lobby, so wait for both.
  [showEditor, draftKey, gameCode, () => state.value === undefined],
  () => {
    if (!showEditor.value || !state.value) return;
    draft.value =
      loadDraft(gameCode.value) ??
      draftFromQuiz(quiz.value, state.value.nextSettings) ??
      newDraft(state.value.nextSettings, question.value?.setup.answerType);
  },
  { immediate: true },
);
const sendError = ref<string>();

function startOver() {
  // A blank Draft means the Host's own Question, not the Quiz's again.
  if (quiz.value) setQuiz(moveTo(quiz.value, null));
  clearDraft();
  draftKey.value += 1;
}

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

async function act(action: () => Promise<{ ok: true } | { ok: false; error: ClientErrorCode }>) {
  busy.value = true;
  error.value = undefined;
  const res = await action();
  if (!res.ok) error.value = errorMessage(res.error);
  busy.value = false;
  return res.ok;
}

async function create() {
  clearDraft();
  clearSavedQuiz();
  await act(() => session.createGame());
}

async function send(request: OpenQuestionRequest) {
  sendError.value = undefined;
  busy.value = true;
  const res = await session.openQuestion(request);
  busy.value = false;
  if (!res.ok) {
    sendError.value = errorMessage(res.error);
    return;
  }
  // Keep the form as it was until the Question has taken its place.
  await moveApplied();
  if (quiz.value) setQuiz(afterSending(quiz.value));
  clearDraft();
  draftKey.value += 1;
  editing.value = false;
}

const closeQuestion = () => act(() => session.closeQuestion());
const revealQuestion = () => act(() => session.revealQuestion());
const cancelQuestion = () => act(() => session.cancelQuestion());
const adjust = (teamId: string, delta: number) => act(() => session.adjustScore({ teamId, delta }));
const removeTeam = (teamId: string) => act(() => session.removeTeam({ teamId }));
const toggleLeaderboard = () =>
  act(() => session.setLeaderboardShown(!state.value?.leaderboardShown));

async function end() {
  if (await act(() => session.endGame())) {
    clearDraft();
    clearSavedQuiz();
  }
}

function hostAnother() {
  session.leave();
}
</script>

<template>
  <PageShell width="wide" :title="heading" :back="!lobby">
    <template #bar>
      <div class="ml-auto flex items-center gap-2 py-2">
        <div v-if="lobby && live && state" class="flex flex-wrap justify-end gap-2">
          <BaseButton
            variant="secondary"
            :disabled="busy || question?.status === 'open'"
            :title="question?.status === 'open' ? 'Wait until the question has closed' : undefined"
            @click="toggleLeaderboard"
          >
            {{ state.leaderboardShown ? 'Hide leaderboard' : 'Show leaderboard' }}
          </BaseButton>
          <ConfirmDialog
            title="End this game?"
            description="Everyone sees the final leaderboard, and nobody can rejoin the game."
            confirm-label="End game"
            @confirm="end"
          >
            <template #trigger>
              <BaseButton variant="secondary">End game</BaseButton>
            </template>
          </ConfirmDialog>
        </div>
        <SoundToggle />
        <MusicToggle />
        <FullScreenButton />
      </div>
    </template>
    <ConnectionBanner :connection="session.connection" />

    <LoadingScene v-if="shown.resuming" message="Reconnecting to your game…" />

    <template v-else-if="lobby && live && state">
      <p v-if="error" role="alert" class="font-medium text-danger">{{ error }}</p>

      <div class="flex flex-col gap-6">
        <LeaderboardTable
          v-if="state.leaderboardShown"
          heading-hidden
          :entries="state.teams"
          :scores-before="scoresBefore"
          @shuffle="play('shuffle')"
        />
        <template v-else>
          <GameCodeDisplay v-if="!question" :game-code="gameCode" :join-url="joinUrl" />
          <QuizPanel
            v-if="showEditor"
            :quiz="quiz"
            @load="playFrom"
            @move="(position) => quiz && playFrom(moveTo(quiz, position))"
            @remove="removeQuiz"
          />
          <QuestionEditor
            v-if="showEditor && draft"
            :key="draftKey"
            :draft="draft"
            :pending="busy"
            :server-error="sendError"
            @change="(d) => saveDraft(gameCode, d)"
            @send="send"
            @discard="startOver"
          />
          <QuestionPanel
            v-else-if="question"
            :question="question"
            :teams="state.teams"
            :ms-left="msLeft"
            :pending="busy"
            @close="closeQuestion"
            @reveal="revealQuestion"
            @cancel="cancelQuestion"
            @next="editing = true"
          />
        </template>
      </div>
    </template>

    <template v-else-if="lobby">
      <ConfettiBurst v-if="state && state.teams.length > 0" />
      <WinnersPodium v-if="state" :entries="state.teams" />
      <LeaderboardTable v-if="state" heading="Final leaderboard" :entries="state.teams" />
      <p v-else class="text-fg-muted">This game has ended. Thanks for hosting!</p>
      <div>
        <BaseButton size="lg" @click="hostAnother">Host another game</BaseButton>
      </div>
    </template>

    <template v-else>
      <p class="mt-auto max-w-prose self-center text-center text-2xl font-bold">
        Create a game, put this screen where everyone can see it, and teams join from their phones
        with the Game Code.
      </p>
      <div class="mb-auto self-center">
        <BaseButton size="xl" :disabled="busy" @click="create">
          <LoadingTiles v-if="busy" small />{{ busy ? 'Creating…' : 'Create a game' }}
        </BaseButton>
      </div>
      <p v-if="error" role="alert" class="font-medium text-danger">{{ error }}</p>
    </template>

    <p v-if="error && lobby && !live" role="alert" class="font-medium text-danger">
      {{ error }}
    </p>

    <template v-if="lobby && live && state" #aside>
      <GameCodeDisplay v-if="question" compact :game-code="gameCode" :join-url="joinUrl" />
      <HostTeamList
        :teams="state.teams"
        :answered-team-ids="inPlay ? question?.answeredTeamIds : undefined"
        @adjust="adjust"
        @remove="removeTeam"
      />
    </template>
  </PageShell>
</template>
