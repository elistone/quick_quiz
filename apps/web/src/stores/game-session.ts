import type {
  Ack,
  AdjustScoreRequest,
  HostState,
  JoinGameRequest,
  LobbyState,
  OpenQuestionRequest,
  RemoveTeamRequest,
  TeamState,
} from '@quick-quiz/game';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { ClientErrorCode } from '@/lib/error-messages.ts';
import { connectSocket, createGameSocket, type GameSocket } from '@/lib/game-socket.ts';
import { clockOffset } from '@/lib/server-clock.ts';
import {
  clearLeftSession,
  clearSession,
  findLeftSession,
  loadSession,
  saveLeftSession,
  saveSession,
  type Role,
} from '@/lib/saved-session.ts';

export type Connection = 'idle' | 'connecting' | 'connected' | 'reconnecting';
export type ClientAck<T extends object = object> = Ack<T> | { ok: false; error: ClientErrorCode };

const REQUEST_TIMEOUT_MS = 8000;

function toErrorCode(error: unknown): ClientErrorCode {
  const message = error instanceof Error ? error.message : '';
  if (message === 'offline' || message === 'protocol-mismatch') return message;
  return 'timeout';
}

/**
 * One live connection to a Game, as a Host or as a Team. Holds the latest
 * lobby and role state from the server and the rejoin token, and resumes
 * automatically after a refresh or a dropped connection.
 */
function defineGameSessionStore(role: Role) {
  return defineStore(`${role}-session`, () => {
    let socket: GameSocket | undefined;
    const lobby = ref<LobbyState>();
    /** The Host Screen's view (Host sessions only). */
    const hostState = ref<HostState>();
    /** This Team's own view (Team sessions only). */
    const teamState = ref<TeamState>();
    /** Add to this device's clock to get the server's; timers count down on the server's. */
    const serverClockOffset = ref(0);
    const teamId = ref<string>();
    const connection = ref<Connection>('idle');
    const ended = ref(false);
    /** The Host removed this Team from the Game (Team sessions only). */
    const removed = ref(false);
    const saved = ref(loadSession(role));

    const me = computed(() => lobby.value?.teams.find((team) => team.id === teamId.value));
    const hasSavedSession = computed(() => saved.value !== undefined);

    function getSocket(): GameSocket {
      if (socket) return socket;
      const created = createGameSocket();
      created.on('connect', () => {
        const wasReconnecting = connection.value === 'reconnecting';
        connection.value = 'connected';
        if (wasReconnecting && saved.value) void resume();
      });
      created.on('disconnect', (reason) => {
        connection.value = reason === 'io client disconnect' ? 'idle' : 'reconnecting';
      });
      created.on('lobby', (state) => {
        lobby.value = state;
      });
      created.on('host:state', (state) => {
        hostState.value = state;
        serverClockOffset.value = clockOffset(state.serverTime);
      });
      created.on('team:state', (state) => {
        teamState.value = state;
        serverClockOffset.value = clockOffset(state.serverTime);
      });
      created.on('team:removed', () => {
        forget();
        lobby.value = undefined;
        teamState.value = undefined;
        teamId.value = undefined;
        removed.value = true;
      });
      created.on('game:ended', () => {
        forget();
        ended.value = true;
        if (lobby.value) lobby.value = { ...lobby.value, status: 'ended' };
      });
      socket = created;
      return created;
    }

    async function ready(): Promise<GameSocket> {
      const s = getSocket();
      if (!s.connected) connection.value = 'connecting';
      await connectSocket(s);
      connection.value = 'connected';
      return s.timeout(REQUEST_TIMEOUT_MS);
    }

    function remember(gameCode: string, token: string) {
      saved.value = { gameCode, token };
      saveSession(role, saved.value);
    }

    function forget() {
      saved.value = undefined;
      clearSession(role);
    }

    async function request<T extends object>(
      send: (s: GameSocket) => Promise<Ack<T>>,
    ): Promise<ClientAck<T>> {
      try {
        return await send(await ready());
      } catch (error) {
        if (!socket?.connected) connection.value = 'idle';
        return { ok: false, error: toErrorCode(error) };
      }
    }

    /** Drops the last Game's state (such as its final Leaderboard) before starting another. */
    function clearGameState() {
      hostState.value = undefined;
      teamState.value = undefined;
    }

    async function createGame() {
      clearGameState();
      const res = await request((s) => s.emitWithAck('host:create'));
      if (res.ok) {
        ended.value = false;
        lobby.value = res.lobby;
        remember(res.gameCode, res.hostToken);
      }
      return res;
    }

    async function joinGame(req: JoinGameRequest) {
      clearGameState();
      // Coming back to a Game this phone left: be the same Team again, with its Score.
      const left = findLeftSession(req.gameCode, req.teamName);
      if (left) {
        const back = await request((s) => s.emitWithAck('team:resume', left));
        if (back.ok) {
          ended.value = false;
          removed.value = false;
          lobby.value = back.lobby;
          teamId.value = back.teamId;
          remember(left.gameCode, left.token);
          clearLeftSession();
          return back;
        }
        if (['offline', 'protocol-mismatch', 'timeout', 'rate-limited'].includes(back.error)) {
          return back;
        }
        clearLeftSession();
      }
      const res = await request((s) => s.emitWithAck('team:join', req));
      if (res.ok) {
        ended.value = false;
        removed.value = false;
        lobby.value = res.lobby;
        teamId.value = res.teamId;
        remember(res.lobby.gameCode, res.teamToken);
      }
      return res;
    }

    /** Rejoins the saved Game, if any. Forgets the session if the server no longer knows it. */
    async function resume() {
      const session = saved.value;
      if (!session) return { ok: false as const, error: 'not-authorized' as const };
      const event = role === 'host' ? 'host:resume' : 'team:resume';
      const res = await request((s) => s.emitWithAck(event, session));
      if (res.ok) {
        lobby.value = res.lobby;
        teamId.value = res.teamId;
      } else if (
        ['game-not-found', 'game-ended', 'not-authorized', 'invalid-game-code'].includes(res.error)
      ) {
        forget();
      }
      return res;
    }

    async function endGame() {
      return request((s) => s.emitWithAck('host:end'));
    }

    const openQuestion = (req: OpenQuestionRequest) =>
      request((s) => s.emitWithAck('host:question:open', req));
    const closeQuestion = () => request((s) => s.emitWithAck('host:question:close'));
    const revealQuestion = () => request((s) => s.emitWithAck('host:question:reveal'));
    const cancelQuestion = () => request((s) => s.emitWithAck('host:question:cancel'));
    const adjustScore = (req: AdjustScoreRequest) =>
      request((s) => s.emitWithAck('host:score:adjust', req));
    const removeTeam = (req: RemoveTeamRequest) =>
      request((s) => s.emitWithAck('host:team:remove', req));
    const setLeaderboardShown = (shown: boolean) =>
      request((s) => s.emitWithAck('host:leaderboard', { shown }));
    const answer = (value: string) =>
      request((s) => s.emitWithAck('team:answer', { answer: value }));

    /**
     * Leaves this Game on this device and disconnects. A Team keeps its name and
     * Score, so its token is put aside in case the same phone joins again.
     */
    function leave() {
      if (role === 'team' && saved.value && me.value) {
        saveLeftSession({ ...saved.value, teamName: me.value.name });
      }
      forget();
      lobby.value = undefined;
      hostState.value = undefined;
      teamState.value = undefined;
      teamId.value = undefined;
      ended.value = false;
      removed.value = false;
      socket?.disconnect();
    }

    return {
      lobby,
      hostState,
      teamState,
      serverClockOffset,
      teamId,
      me,
      connection,
      ended,
      removed,
      hasSavedSession,
      createGame,
      joinGame,
      resume,
      endGame,
      openQuestion,
      closeQuestion,
      revealQuestion,
      cancelQuestion,
      adjustScore,
      removeTeam,
      setLeaderboardShown,
      answer,
      leave,
    };
  });
}

export const useHostSession = defineGameSessionStore('host');
export const useTeamSession = defineGameSessionStore('team');
