import type { Server as HttpServer } from 'node:http';
import {
  HandshakeAuthSchema,
  JoinGameRequestSchema,
  ResumeRequestSchema,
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
  /** Trust X-Forwarded-For for client addresses (only behind your own reverse proxy). */
  trustProxy: boolean;
  /** Most live Games one network address may host at once. */
  maxGamesPerAddress: number;
  /** Most requests one connection may send per window. */
  rateLimit: { max: number; windowMs: number };
  /** How often to close ended and idle Games. */
  sweepIntervalMs: number;
}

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

function clientAddress(socket: GameSocket, trustProxy: boolean): string {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  if (trustProxy && typeof forwarded === 'string') {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return socket.handshake.address;
}

export function attachRealtime(httpServer: HttpServer, options: RealtimeOptions) {
  const { registry, now, log } = options;
  /** Open connections per Team, so a Team shows as away only when its last tab goes. */
  const teamConnections = new Map<string, number>();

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

  const broadcastLobby = (game: Game) => {
    io.to(room(game.code)).emit('lobby', game.view());
  };

  function closeGame(game: Game) {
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

  io.on('connection', (socket: GameSocket) => {
    socket.data.address = clientAddress(socket, options.trustProxy);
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
