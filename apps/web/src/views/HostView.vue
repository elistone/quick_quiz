<script setup lang="ts">
import { EyeOff } from '@lucide/vue';
import {
  DEFAULT_QUESTION_SETTINGS,
  type AnswerType,
  type OpenQuestionRequest,
} from '@quick-quiz/game';
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue';
import LeaderboardTable from '@/components/game/LeaderboardTable.vue';
import WinnersPodium from '@/components/game/WinnersPodium.vue';
import HostTeamList from '@/components/host/HostTeamList.vue';
import QuestionEditor from '@/components/host/QuestionEditor.vue';
import QuestionPanel from '@/components/host/QuestionPanel.vue';
import QuizPicker from '@/components/host/QuizPicker.vue';
import SettingsPanel from '@/components/host/SettingsPanel.vue';
import ConnectionBanner from '@/components/lobby/ConnectionBanner.vue';
import GameCodeDisplay from '@/components/lobby/GameCodeDisplay.vue';
import ConfettiBurst from '@/components/team/ConfettiBurst.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import FullScreenButton from '@/components/ui/FullScreenButton.vue';
import LoadingScene from '@/components/ui/LoadingScene.vue';
import LoadingTiles from '@/components/ui/LoadingTiles.vue';
import PageShell from '@/components/ui/PageShell.vue';
import SwitchRow from '@/components/ui/SwitchRow.vue';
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
import { hideAnswers } from '@/lib/hide-answers.ts';
import {
  newDraft,
  settingsIn,
  type DraftSettings,
  type QuestionDraft,
} from '@/lib/question-draft.ts';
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

const settingsOpen = ref(false);

/** During a Game only the live part moves between scenes: the next Question stays put. */
const PANEL_SCENES = /^(lobby|board|question:)/;
const still = ref(false);

// What's on screen: the session's latest, except while one scene moves to the next.
const shown = useScene({
  source: () => ({
    lobby: session.lobby,
    state: session.hostState,
    resuming: resuming.value,
  }),
  scene: (now) => {
    if (now.resuming) return 'resuming';
    if (!now.lobby) return 'start';
    if (now.lobby.status !== 'lobby') return 'ended';
    if (!now.state) return undefined;
    if (now.state.leaderboardShown) return 'board';
    const current = now.state.question;
    return current ? `question:${String(current.number)}` : 'lobby';
  },
  moveFor: (from, to) => {
    still.value = PANEL_SCENES.test(from ?? '') && PANEL_SCENES.test(to);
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

/** Why the next Question can't be sent yet. */
const blocked = computed(() =>
  inPlay.value
    ? `Question ${String(question.value?.number)} is still on. You can send this once it’s revealed or cancelled.`
    : undefined,
);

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
  showDraft(freshDraft());
}

function removeQuiz() {
  quiz.value = undefined;
  clearSavedQuiz();
}

// The Draft: always on screen, and kept in this browser until it's sent, so a refresh
// doesn't lose it. Its settings live in the Settings panel and carry over to the next.
const draftKey = ref(0);
const draft = ref<QuestionDraft>();
const settings = ref<DraftSettings>();
const sendError = ref<string>();

function showDraft(next: QuestionDraft) {
  draft.value = next;
  settings.value = settingsIn(next);
  draftKey.value += 1;
  saveDraft(gameCode.value, next);
}

/** The Quiz's Question, or a blank one. */
function freshDraft(answerType?: AnswerType): QuestionDraft {
  const last = state.value?.nextSettings ?? DEFAULT_QUESTION_SETTINGS;
  return {
    ...(draftFromQuiz(quiz.value, last) ?? newDraft(last, answerType)),
    ...settings.value,
  };
}

watch(
  // The Host's state can arrive just after the lobby, so wait for this Game's.
  () => (state.value?.gameCode === gameCode.value && live.value ? gameCode.value : ''),
  (code) => {
    draft.value = undefined;
    settings.value = undefined;
    if (code) showDraft(loadDraft(code) ?? freshDraft(question.value?.setup.answerType));
  },
  { immediate: true },
);

function startOver() {
  // A blank Draft means the Host's own Question, not the Quiz's again.
  if (quiz.value) setQuiz(moveTo(quiz.value, null));
  showDraft(freshDraft());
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
  // Keep the form as it was until the Question is up beside it.
  await moveApplied();
  if (quiz.value) setQuiz(afterSending(quiz.value));
  showDraft(freshDraft(request.answerType));
}

const closeQuestion = () => act(() => session.closeQuestion());
const revealQuestion = () => act(() => session.revealQuestion());
const cancelQuestion = () => act(() => session.cancelQuestion());
const adjust = (teamId: string, delta: number) => act(() => session.adjustScore({ teamId, delta }));
const removeTeam = (teamId: string) => act(() => session.removeTeam({ teamId }));
const toggleLeaderboard = () =>
  act(() => session.setLeaderboardShown(!state.value?.leaderboardShown));

async function end() {
  settingsOpen.value = false;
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
  <PageShell
    :width="lobby && live && state ? 'full' : 'wide'"
    :title="heading"
    :back="!lobby"
    :still="still"
  >
    <template #bar>
      <div class="ml-auto flex items-center gap-2 py-2">
        <BaseButton
          v-if="lobby && live && state"
          variant="secondary"
          :disabled="busy || question?.status === 'open'"
          :title="question?.status === 'open' ? 'Wait until the question has closed' : undefined"
          @click="toggleLeaderboard"
        >
          {{ state.leaderboardShown ? 'Hide leaderboard' : 'Show leaderboard' }}
        </BaseButton>
        <SettingsPanel
          v-model:open="settingsOpen"
          v-model:settings="settings"
          :quiz="quiz"
          @load="playFrom"
          @remove="removeQuiz"
          @end="end"
        />
        <FullScreenButton />
      </div>
    </template>
    <ConnectionBanner :connection="session.connection" />

    <LoadingScene v-if="shown.resuming" message="Reconnecting to your game…" />

    <template v-else-if="lobby && live && state">
      <p v-if="error" role="alert" class="font-medium text-danger">{{ error }}</p>

      <!-- On the left, what's happening now; on the right, the next Question, always there. -->
      <div class="grid items-start gap-6 xl:grid-cols-2">
        <div class="min-w-0" :data-part="still ? 'content' : undefined">
          <LeaderboardTable
            v-if="state.leaderboardShown"
            heading-hidden
            :entries="state.teams"
            :scores-before="scoresBefore"
            @shuffle="play('shuffle')"
          />
          <GameCodeDisplay v-else-if="!question" :game-code="gameCode" :join-url="joinUrl" />
          <QuestionPanel
            v-else
            :question="question"
            :teams="state.teams"
            :ms-left="msLeft"
            :hide-answers="hideAnswers"
            :pending="busy"
            @close="closeQuestion"
            @reveal="revealQuestion"
            @cancel="cancelQuestion"
          />
        </div>
        <QuestionEditor
          v-if="draft && settings"
          :key="draftKey"
          class="min-w-0"
          :draft="draft"
          :settings="settings"
          :hide-answers="hideAnswers"
          :blocked="blocked"
          :pending="busy"
          :server-error="sendError"
          @change="(changed) => saveDraft(gameCode, changed)"
          @send="send"
          @discard="startOver"
          @open-settings="settingsOpen = true"
        >
          <template v-if="quiz" #quiz>
            <QuizPicker
              :quiz="quiz"
              @move="(position) => quiz && playFrom(moveTo(quiz, position))"
            />
          </template>
        </QuestionEditor>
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
        Create a game, and teams join from their phones with the Game Code. You run it all from this
        screen.
      </p>
      <div class="w-full max-w-md self-center rounded-3xl bg-surface px-5 py-2">
        <SwitchRow
          v-model="hideAnswers"
          label="Hide answers"
          hint="Turn this on if the room can see this screen."
          :icon="EyeOff"
        />
      </div>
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
