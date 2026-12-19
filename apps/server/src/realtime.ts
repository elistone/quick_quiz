import type { Server as HttpServer } from 'node:http';
import {
  AdjustScoreRequestSchema,
  AnswerRequestSchema,
  HandshakeAuthSchema,
  JoinGameRequestSchema,
  LeaderboardRequestSchema,
  RemoveTeamRequestSchema,
  ResumeRequestSchema,
  parseQuestionSetup,
  type Ack,
  type ClientToServerEvents,
  type ErrorCode,
  type Game,
  type HostCreated,
  type Resumed,
  type ServerToClientEvents,
  type TeamJoined,
} from '@quick-quiz/game';
import type { FastifyBaseLogger } from 'fastify';
import { Server, type Socket } from 'socket.io';
import type { GameRegistry } from './game-registry.ts';
import { RateLimiter } from './rate-limiter.ts';

interface SocketData {
  gameCode?: string | undefined;
  role?: 'host' | 'team' | undefined;
  teamId?: string | undefined;
  address?: string;
  limiter?: RateLimiter;
}

type GameServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;
type GameSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export interface RealtimeOptions {
  registry: GameRegistry;
  now: () => number;
  log: FastifyBaseLogger;
  /** Origins allowed to connect besides the server's own host (exact `scheme://host[:port]`). */
  allowedOrigins: string[];
  /**
   * How many of your own reverse proxies add to X-Forwarded-For; 0 ignores the header.
   * Clients can put anything at the front of it, so only the entries your proxies added count.
   */
  trustedProxies: number;
  /** Most live Games one network address may host at once. */
  maxGamesPerAddress: number;
  /** Most requests one connection may send per window. */
  rateLimit: { max: number; windowMs: number };
  /** How often to close ended and idle Games. */
  sweepIntervalMs: number;
  /** Runs `callback` after `delayMs`; returns a cancel function. Injected so tests control time. */
  schedule?: (callback: () => void, delayMs: number) => () => void;
}

const defaultSchedule = (callback: () => void, delayMs: number) => {
  const timer = setTimeout(callback, delayMs);
  timer.unref();
  return () => {
    clearTimeout(timer);
  };
};

const room = (code: string) => `game:${code}`;
const teamKey = (code: string, teamId: string) => `${code}:${teamId}`;
const fail = (error: ErrorCode) => ({ ok: false as const, error });

/** Connections from another site are refused; same-host (and configured) origins are allowed. */
function isAllowedOrigin(origin: string | undefined, host: string | undefined, allowed: string[]) {
  if (!origin) return true; // Non-browser clients (tests, native apps) send no Origin.
  if (allowed.includes(origin)) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function clientAddress(socket: GameSocket, trustedProxies: number): string {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  if (trustedProxies > 0 && typeof forwarded === 'string') {
    // Each proxy appends the address it saw, so count back from the end.
    const address = forwarded.split(',').at(-trustedProxies)?.trim();
    if (address) return address;
  }
  return socket.handshake.address;
}

export function attachRealtime(httpServer: HttpServer, options: RealtimeOptions) {
  const { registry, now, log } = options;
  const schedule = options.schedule ?? defaultSchedule;
  /** Open connections per Team, so a Team shows as away only when its last tab goes. */
  const teamConnections = new Map<string, number>();
  /** Cancels the timer of each Game's Open Question. */
  const questionTimers = new Map<string, () => void>();

  const io: GameServer = new Server(httpServer, {
    serveClient: false,
    maxHttpBufferSize: 16 * 1024,
    allowRequest: (req, callback) => {
      callback(null, isAllowedOrigin(req.headers.origin, req.headers.host, options.allowedOrigins));
    },
  });

  io.use((socket, next) => {
    const auth = HandshakeAuthSchema.safeParse(socket.handshake.auth);
    next(auth.success ? undefined : new Error('protocol-mismatch'));
  });

  /** Sends every screen in the Game what it may see: the public lobby, the Host's view, each Team's own view. */
  function broadcastLobby(game: Game) {
    io.to(room(game.code)).emit('lobby', game.view());
    const serverTime = now();
    const hostState = { ...game.hostView(), serverTime };
    // Only this Game's sockets, not every connection on the server.
    for (const id of io.sockets.adapter.rooms.get(room(game.code)) ?? []) {
      const socket = io.sockets.sockets.get(id);
      if (socket?.data.gameCode !== game.code) continue;
      if (socket.data.role === 'host') socket.emit('host:state', hostState);
      if (socket.data.role === 'team' && socket.data.teamId) {
        const view = game.teamView(socket.data.teamId);
        if (view) socket.emit('team:state', { ...view, serverTime });
      }
    }
  }

  function stopQuestionTimer(code: string) {
    questionTimers.get(code)?.();
    questionTimers.delete(code);
  }

  /** The server owns the timer (ADR-0001): it closes the Question when its time is up. */
  function startQuestionTimer(game: Game) {
    stopQuestionTimer(game.code);
    const closesAt = game.currentQuestion?.closesAt;
    if (closesAt === undefined) return;
    const cancel = schedule(
      () => {
        questionTimers.delete(game.code);
        if (game.closeQuestionIfDue(now())) broadcastLobby(game);
        else if (game.currentQuestion?.status === 'open') startQuestionTimer(game);
      },
      Math.max(0, closesAt - now()),
    );
    questionTimers.set(game.code, cancel);
  }

  function closeGame(game: Game) {
    stopQuestionTimer(game.code);
    if (game.status !== 'ended') game.end(now());
    // Everyone sees the final Leaderboard before the Game goes away.
    broadcastLobby(game);
    io.to(room(game.code)).emit('game:ended');
    for (const socket of io.sockets.sockets.values()) {
      if (socket.data.gameCode === game.code) leaveCurrent(socket, { quiet: true });
    }
    registry.remove(game.code);
  }

  function addTeamConnection(code: string, teamId: string) {
    const key = teamKey(code, teamId);
    teamConnections.set(key, (teamConnections.get(key) ?? 0) + 1);
  }

  /** Drops one connection of a Team; marks the Team away when it was the last one. */
  function releaseTeamConnection(code: string, teamId: string, quiet: boolean) {
    const key = teamKey(code, teamId);
    const remaining = (teamConnections.get(key) ?? 1) - 1;
    if (remaining > 0) {
      teamConnections.set(key, remaining);
      return;
    }
    teamConnections.delete(key);
    if (quiet) return;
    const found = registry.find(code);
    if (!found.ok) return;
    found.game.setConnected(teamId, false, now());
    broadcastLobby(found.game);
  }

  /** Leaves whatever Game this connection was in, as Host or Team. */
  function leaveCurrent(socket: GameSocket, { quiet = false } = {}) {
    const { gameCode, role, teamId } = socket.data;
    if (!gameCode) return;
    void socket.leave(room(gameCode));
    if (role === 'team' && teamId) releaseTeamConnection(gameCode, teamId, quiet);
    socket.data.gameCode = undefined;
    socket.data.role = undefined;
    socket.data.teamId = undefined;
  }

  function enterAsHost(socket: GameSocket, code: string) {
    leaveCurrent(socket);
    socket.data.gameCode = code;
    socket.data.role = 'host';
    void socket.join(room(code));
  }

  function enterAsTeam(socket: GameSocket, code: string, teamId: string) {
    leaveCurrent(socket);
    socket.data.gameCode = code;
    socket.data.role = 'team';
    socket.data.teamId = teamId;
    addTeamConnection(code, teamId);
    void socket.join(room(code));
  }

  /**
   * Registers a handler that is safe against hostile clients: events without an
   * acknowledgement callback are dropped, floods are rate-limited, and a throw
   * becomes an error reply instead of crashing the process.
   */
  function handle<R extends object>(
    socket: GameSocket,
    event: keyof ClientToServerEvents,
    handler: (payload: unknown, reply: (res: Ack<R>) => void) => void,
  ) {
    socket.on(event, (...args: unknown[]) => {
      const ack = args.at(-1);
      if (typeof ack !== 'function') return;
      const reply = ack as (res: Ack<R>) => void;
      if (socket.data.limiter?.allow(now()) === false) {
        reply(fail('rate-limited'));
        return;
      }
      try {
        handler(args.length > 1 ? args[0] : undefined, reply);
      } catch (error) {
        log.error({ err: error, event }, 'socket handler failed');
        reply(fail('server-error'));
      }
    });
  }

  /** The Game this connection hosts, or an error to send back. */
  function hostedGame(socket: GameSocket) {
    const { gameCode, role } = socket.data;
    if (role !== 'host' || !gameCode)
      return { ok: false as const, error: 'not-authorized' as const };
    return registry.find(gameCode);
  }

  io.on('connection', (socket: GameSocket) => {
    socket.data.address = clientAddress(socket, options.trustedProxies);
    socket.data.limiter = new RateLimiter(options.rateLimit.max, options.rateLimit.windowMs);

    handle<HostCreated>(socket, 'host:create', (_payload, ack) => {
      // One live Game per connection: creating another ends the previous one.
      if (socket.data.role === 'host' && socket.data.gameCode) {
        const previous = registry.find(socket.data.gameCode);
        if (previous.ok) {
          previous.game.end(now());
          closeGame(previous.game);
        }
      }
      const address = socket.data.address ?? 'unknown';
      if (registry.countCreatedBy(address) >= options.maxGamesPerAddress) {
        return ack(fail('rate-limited'));
      }
      const created = registry.create(now(), address);
      if (!created) return ack(fail('server-busy'));
      enterAsHost(socket, created.game.code);
      ack({
        ok: true,
        gameCode: created.game.code,
        hostToken: created.hostToken,
        lobby: created.game.view(),
      });
      socket.emit('host:state', { ...created.game.hostView(), serverTime: now() });
    });

    handle<Resumed>(socket, 'host:resume', (raw, ack) => {
      const req = ResumeRequestSchema.safeParse(raw);
      if (!req.success) return ack(fail('invalid-request'));
      const found = registry.find(req.data.gameCode);
      if (!found.ok) return ack(fail(found.error));
      if (!registry.isHost(found.game.code, req.data.token)) return ack(fail('not-authorized'));
      found.game.touch(now());
      enterAsHost(socket, found.game.code);
      ack({ ok: true, lobby: found.game.view() });
      socket.emit('host:state', { ...found.game.hostView(), serverTime: now() });
    });

    handle<object>(socket, 'host:end', (_payload, ack) => {
      const { gameCode, role } = socket.data;
      if (role !== 'host' || !gameCode) return ack(fail('not-authorized'));
      const found = registry.find(gameCode);
      if (!found.ok) return ack(fail(found.error));
      found.game.end(now());
      ack({ ok: true });
      closeGame(found.game);
    });

    handle<object>(socket, 'host:question:open', (raw, ack) => {
      const found = hostedGame(socket);
      if (!found.ok) return ack(fail(found.error));
      const parsed = parseQuestionSetup(raw);
      if (!parsed.ok) return ack(fail(parsed.error));
      const opened = found.game.openQuestion(parsed.setup, now());
      if (!opened.ok) return ack(fail(opened.error));
      startQuestionTimer(found.game);
      ack({ ok: true });
      broadcastLobby(found.game);
    });

    handle<object>(socket, 'host:question:close', (_payload, ack) => {
      const found = hostedGame(socket);
      if (!found.ok) return ack(fail(found.error));
      const closed = found.game.closeQuestion(now());
      if (!closed.ok) return ack(fail(closed.error));
      stopQuestionTimer(found.game.code);
      ack({ ok: true });
      broadcastLobby(found.game);
    });

    handle<object>(socket, 'host:question:reveal', (_payload, ack) => {
      const found = hostedGame(socket);
      if (!found.ok) return ack(fail(found.error));
      const revealed = found.game.revealQuestion(now());
      if (!revealed.ok) return ack(fail(revealed.error));
      stopQuestionTimer(found.game.code);
      ack({ ok: true });
      broadcastLobby(found.game);
    });

    handle<object>(socket, 'host:question:cancel', (_payload, ack) => {
      const found = hostedGame(socket);
      if (!found.ok) return ack(fail(found.error));
      const cancelled = found.game.cancelQuestion(now());
      if (!cancelled.ok) return ack(fail(cancelled.error));
      stopQuestionTimer(found.game.code);
      ack({ ok: true });
      broadcastLobby(found.game);
    });

    handle<object>(socket, 'host:score:adjust', (raw, ack) => {
      const found = hostedGame(socket);
      if (!found.ok) return ack(fail(found.error));
      const req = AdjustScoreRequestSchema.safeParse(raw);
      if (!req.success) return ack(fail('invalid-request'));
      const adjusted = found.game.adjustScore(req.data.teamId, req.data.delta, now());
      if (!adjusted.ok) return ack(fail(adjusted.error));
      ack({ ok: true });
      broadcastLobby(found.game);
    });

    handle<object>(socket, 'host:team:remove', (raw, ack) => {
      const found = hostedGame(socket);
      if (!found.ok) return ack(fail(found.error));
      const req = RemoveTeamRequestSchema.safeParse(raw);
      if (!req.success) return ack(fail('invalid-request'));
      const { game } = found;
      const { teamId } = req.data;
      const removed = game.removeTeam(teamId, now());
      if (!removed.ok) return ack(fail(removed.error));
      // Its token stops working, and every tab it has open leaves the Game.
      registry.revokeTeamCredentials(game.code, teamId);
      for (const id of [...(io.sockets.adapter.rooms.get(room(game.code)) ?? [])]) {
        const member = io.sockets.sockets.get(id);
        if (member?.data.role !== 'team' || member.data.teamId !== teamId) continue;
        member.emit('team:removed');
        leaveCurrent(member, { quiet: true });
      }
      ack({ ok: true });
      broadcastLobby(game);
    });

    handle<object>(socket, 'host:leaderboard', (raw, ack) => {
      const found = hostedGame(socket);
      if (!found.ok) return ack(fail(found.error));
      const req = LeaderboardRequestSchema.safeParse(raw);
      if (!req.success) return ack(fail('invalid-request'));
      const set = found.game.setLeaderboardShown(req.data.shown, now());
      if (!set.ok) return ack(fail(set.error));
      ack({ ok: true });
      broadcastLobby(found.game);
    });

    handle<object>(socket, 'team:answer', (raw, ack) => {
      const { gameCode, role, teamId } = socket.data;
      if (role !== 'team' || !gameCode || !teamId) return ack(fail('not-authorized'));
      const req = AnswerRequestSchema.safeParse(raw);
      if (!req.success) return ack(fail('invalid-request'));
      const found = registry.find(gameCode);
      if (!found.ok) return ack(fail(found.error));
      const wasOpen = found.game.currentQuestion?.status === 'open';
      const answered = found.game.answer(teamId, req.data.answer, now());
      if (!answered.ok) {
        // This late answer found the deadline passed before the timer fired: tell everyone it closed.
        if (wasOpen && found.game.currentQuestion?.status === 'closed') {
          stopQuestionTimer(found.game.code);
          broadcastLobby(found.game);
        }
        return ack(fail(answered.error));
      }
      ack({ ok: true });
      broadcastLobby(found.game);
    });

    handle<TeamJoined>(socket, 'team:join', (raw, ack) => {
      const req = JoinGameRequestSchema.safeParse(raw);
      if (!req.success) return ack(fail('invalid-request'));
      const found = registry.find(req.data.gameCode);
      if (!found.ok) return ack(fail(found.error));
      const { game } = found;

      const credentials = registry.issueTeamCredentials(game.code);
      if (!credentials) return ack(fail('game-not-found'));
      const joined = game.join(credentials.teamId, req.data.teamName, now());
      if (!joined.ok) {
        registry.revokeTeamCredentials(game.code, credentials.teamId);
        return ack(fail(joined.error));
      }

      enterAsTeam(socket, game.code, credentials.teamId);
      ack({ ok: true, ...credentials, lobby: game.view() });
      broadcastLobby(game);
    });

    handle<Resumed>(socket, 'team:resume', (raw, ack) => {
      const req = ResumeRequestSchema.safeParse(raw);
      if (!req.success) return ack(fail('invalid-request'));
      const found = registry.find(req.data.gameCode);
      if (!found.ok) return ack(fail(found.error));
      const { game } = found;
      const teamId = registry.teamForToken(game.code, req.data.token);
      if (!teamId || !game.hasTeam(teamId)) return ack(fail('not-authorized'));
      if (game.status === 'ended') return ack(fail('game-ended'));

      enterAsTeam(socket, game.code, teamId);
      game.setConnected(teamId, true, now());
      ack({ ok: true, teamId, lobby: game.view() });
      broadcastLobby(game);
    });

    socket.on('disconnect', () => {
      leaveCurrent(socket);
    });
  });

  const sweep = setInterval(() => {
    for (const game of registry.expired(now())) closeGame(game);
  }, options.sweepIntervalMs);
  sweep.unref();

  return {
    io,
    close: async () => {
      clearInterval(sweep);
      await io.close();
    },
  };
}
