import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  GAME_IDLE_TIMEOUT_MS,
  PROTOCOL_VERSION,
  type ClientToServerEvents,
  type LobbyState,
  type ServerToClientEvents,
} from '@quick-quiz/game';
import { io as connectClient, type Socket } from 'socket.io-client';
import { afterEach, describe, expect, it } from 'vitest';
import { buildServer, type ServerOptions } from './app.ts';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const cleanups: (() => Promise<void> | void)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function startServer(options: ServerOptions = {}) {
  const server = await buildServer(options);
  await server.app.listen({ port: 0, host: '127.0.0.1' });
  cleanups.push(() => server.app.close());
  const address = server.app.server.address();
  if (!address || typeof address === 'string') throw new Error('no address');
  return { ...server, url: `http://127.0.0.1:${String(address.port)}` };
}

function connect(
  url: string,
  { auth = { protocolVersion: PROTOCOL_VERSION }, origin }: { auth?: object; origin?: string } = {},
): Promise<Client> {
  const socket: Client = connectClient(url, {
    auth,
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
    ...(origin ? { extraHeaders: { origin } } : {}),
  });
  cleanups.push(() => void socket.disconnect());
  return new Promise((resolve, reject) => {
    socket.once('connect', () => {
      resolve(socket);
    });
    socket.once('connect_error', reject);
  });
}

function next<E extends keyof ServerToClientEvents>(
  socket: Client,
  event: E,
): Promise<Parameters<ServerToClientEvents[E]>> {
  return new Promise((resolve) => {
    socket.once(event, ((...args: Parameters<ServerToClientEvents[E]>) => {
      resolve(args);
    }) as never);
  });
}

async function hostAGame(url: string) {
  const host = await connect(url);
  const created = await host.emitWithAck('host:create');
  if (!created.ok) throw new Error(created.error);
  return { host, ...created };
}

async function joinAs(url: string, gameCode: string, teamName: string) {
  const team = await connect(url);
  const joined = await team.emitWithAck('team:join', { gameCode, teamName });
  return { team, joined };
}

const names = (lobby: LobbyState) =>
  lobby.teams.map((t) => `${t.name}${t.connected ? '' : ' (away)'}`);

describe('creating and joining a Game', () => {
  it('gives the Host a Game Code and shows joining Teams live', async () => {
    const { url } = await startServer();
    const { host, gameCode, hostToken, lobby } = await hostAGame(url);

    expect(gameCode).toMatch(/^[BCDFGHJKLMNPQRSTVWXZ]{4}$/);
    expect(hostToken.length).toBeGreaterThan(30);
    expect(lobby).toEqual({ gameCode, status: 'lobby', teams: [] });

    const hostSees = next(host, 'lobby');
    const { joined } = await joinAs(url, gameCode.toLowerCase(), '  Quiz  Rascals ');

    expect(joined).toMatchObject({ ok: true, lobby: { teams: [{ name: 'Quiz Rascals' }] } });
    const [state] = await hostSees;
    expect(names(state)).toEqual(['Quiz Rascals']);
  });

  it('explains why a join was refused', async () => {
    const { url } = await startServer();
    const { gameCode } = await hostAGame(url);
    await joinAs(url, gameCode, 'Quiz Rascals');

    expect((await joinAs(url, 'ZZZZ', 'Anyone')).joined).toEqual({
      ok: false,
      error: 'game-not-found',
    });
    expect((await joinAs(url, 'AEIO', 'Anyone')).joined).toEqual({
      ok: false,
      error: 'invalid-game-code',
    });
    expect((await joinAs(url, gameCode, 'QUIZ RASCALS')).joined).toEqual({
      ok: false,
      error: 'name-taken',
    });
    expect((await joinAs(url, gameCode, '')).joined).toEqual({
      ok: false,
      error: 'invalid-team-name',
    });

    const team = await connect(url);
    expect(await team.emitWithAck('team:join', { nonsense: true } as never)).toEqual({
      ok: false,
      error: 'invalid-request',
    });
  });
});

describe('rejoining after a refresh or dropped connection', () => {
  it('marks a Team away when it drops, and back when it resumes with its token', async () => {
    const { url } = await startServer();
    const { host, gameCode } = await hostAGame(url);
    const joinSeen = next(host, 'lobby');
    const { team, joined } = await joinAs(url, gameCode, 'Quiz Rascals');
    if (!joined.ok) throw new Error(joined.error);
    await joinSeen;

    const away = next(host, 'lobby');
    team.disconnect();
    expect(names((await away)[0])).toEqual(['Quiz Rascals (away)']);

    const back = next(host, 'lobby');
    const phone = await connect(url);
    const resumed = await phone.emitWithAck('team:resume', { gameCode, token: joined.teamToken });

    expect(resumed).toMatchObject({ ok: true, teamId: joined.teamId });
    expect(names((await back)[0])).toEqual(['Quiz Rascals']);
  });

  it('lets the Host resume only with the Host token', async () => {
    const { url } = await startServer();
    const { gameCode, hostToken } = await hostAGame(url);
    const { joined } = await joinAs(url, gameCode, 'Quiz Rascals');
    if (!joined.ok) throw new Error(joined.error);

    const laptop = await connect(url);
    expect(await laptop.emitWithAck('host:resume', { gameCode, token: joined.teamToken })).toEqual({
      ok: false,
      error: 'not-authorized',
    });
    expect(await laptop.emitWithAck('host:resume', { gameCode, token: hostToken })).toMatchObject({
      ok: true,
      lobby: { gameCode },
    });
  });

  it('refuses a Team resume with a wrong token', async () => {
    const { url } = await startServer();
    const { gameCode } = await hostAGame(url);
    const phone = await connect(url);

    expect(await phone.emitWithAck('team:resume', { gameCode, token: 'guessed' })).toEqual({
      ok: false,
      error: 'not-authorized',
    });
  });
});

describe('ending a Game', () => {
  it('tells every Team when the Host ends it, and forgets the Game', async () => {
    const { url } = await startServer();
    const { host, gameCode } = await hostAGame(url);
    const { team, joined } = await joinAs(url, gameCode, 'Quiz Rascals');
    if (!joined.ok) throw new Error(joined.error);

    const ended = next(team, 'game:ended');
    expect(await host.emitWithAck('host:end')).toEqual({ ok: true });
    await ended;

    const phone = await connect(url);
    expect(await phone.emitWithAck('team:resume', { gameCode, token: joined.teamToken })).toEqual({
      ok: false,
      error: 'game-not-found',
    });
  });

  it('only lets the Host end the Game', async () => {
    const { url } = await startServer();
    const { gameCode } = await hostAGame(url);
    const { team } = await joinAs(url, gameCode, 'Quiz Rascals');

    expect(await team.emitWithAck('host:end')).toEqual({ ok: false, error: 'not-authorized' });
  });

  it('closes a Game that has been idle for the timeout', async () => {
    let now = 1_000_000;
    const { url } = await startServer({ now: () => now, sweepIntervalMs: 10 });
    const { gameCode } = await hostAGame(url);
    const { team } = await joinAs(url, gameCode, 'Quiz Rascals');

    const ended = next(team, 'game:ended');
    now += GAME_IDLE_TIMEOUT_MS;
    await ended;
  });
});

describe('abuse resistance', () => {
  it('survives events sent without an acknowledgement callback', async () => {
    const { url } = await startServer();
    const rude = await connect(url);
    const raw = rude as unknown as { emit: (event: string, ...args: unknown[]) => void };
    raw.emit('team:join', {});
    raw.emit('host:create');
    raw.emit('host:create', 123);
    raw.emit('host:end');

    const { gameCode } = await hostAGame(url);
    expect(gameCode).toHaveLength(4);
  });

  it('lets one connection host only one Game at a time', async () => {
    const { url, registry } = await startServer();
    const { host, gameCode: first } = await hostAGame(url);
    const { team } = await joinAs(url, first, 'Quiz Rascals');

    const firstEnded = next(team, 'game:ended');
    const second = await host.emitWithAck('host:create');
    expect(second.ok).toBe(true);
    await firstEnded;
    expect(registry.size).toBe(1);
  });

  it('caps how many live Games one address can host', async () => {
    const { url } = await startServer({ maxGamesPerAddress: 2 });
    await hostAGame(url);
    await hostAGame(url);
    const third = await connect(url);

    expect(await third.emitWithAck('host:create')).toEqual({ ok: false, error: 'rate-limited' });
  });

  it('rate-limits a connection that floods requests', async () => {
    const { url } = await startServer({ rateLimit: { max: 3, windowMs: 60_000 } });
    const flooder = await connect(url);
    const results = [];
    for (let i = 0; i < 4; i++) {
      results.push(
        await flooder.emitWithAck('team:join', { gameCode: 'ZZZZ', teamName: `T${String(i)}` }),
      );
    }

    expect(results.map((r) => (r.ok ? 'ok' : r.error))).toEqual([
      'game-not-found',
      'game-not-found',
      'game-not-found',
      'rate-limited',
    ]);
  });

  it('marks the old Team away when a connection joins again under a new name', async () => {
    const { url } = await startServer();
    const { host, gameCode } = await hostAGame(url);
    const phone = await connect(url);
    const firstSeen = next(host, 'lobby');
    await phone.emitWithAck('team:join', { gameCode, teamName: 'Quiz Rascals' });
    await firstSeen;

    const secondSeen = next(host, 'lobby');
    await phone.emitWithAck('team:join', { gameCode, teamName: 'Brainiacs' });
    const [lobby] = await secondSeen;
    expect(names(lobby)).toEqual(['Quiz Rascals (away)', 'Brainiacs']);
  });

  it('keeps a Team connected while another of its tabs is still open', async () => {
    const { url } = await startServer();
    const { host, gameCode } = await hostAGame(url);
    const { team, joined } = await joinAs(url, gameCode, 'Quiz Rascals');
    if (!joined.ok) throw new Error(joined.error);
    const secondTab = await connect(url);
    await secondTab.emitWithAck('team:resume', { gameCode, token: joined.teamToken });

    team.disconnect();
    await new Promise((resolve) => setTimeout(resolve, 50));
    const seen = next(host, 'lobby');
    await joinAs(url, gameCode, 'Brainiacs');

    expect(names((await seen)[0])).toEqual(['Quiz Rascals', 'Brainiacs']);
  });
});

describe('connection rules', () => {
  it('refuses clients speaking another protocol version', async () => {
    const { url } = await startServer();

    await expect(connect(url, { auth: { protocolVersion: 999 } })).rejects.toThrow(
      'protocol-mismatch',
    );
  });

  it('refuses browser connections from another site', async () => {
    const { url } = await startServer();

    await expect(connect(url, { origin: 'https://evil.example' })).rejects.toThrow();
    await expect(connect(url, { origin: url })).resolves.toBeDefined();
  });
});

describe('HTTP', () => {
  it('reports health and protocol info', async () => {
    const { app } = await startServer({ version: '1.2.3' });

    expect((await app.inject('/healthz')).json()).toEqual({ status: 'ok' });
    expect((await app.inject('/api/info')).json()).toEqual({
      name: 'Quick Quiz',
      version: '1.2.3',
      protocolVersion: PROTOCOL_VERSION,
    });
  });

  it('serves the web app with client-side routes and security headers', async () => {
    const staticDir = mkdtempSync(join(tmpdir(), 'qq-web-'));
    writeFileSync(join(staticDir, 'index.html'), '<!doctype html><title>Quick Quiz</title>');
    const { app } = await startServer({ staticDir });

    const page = await app.inject('/join/BCDF');
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('<title>Quick Quiz</title>');
    expect(page.headers['content-security-policy']).toContain("default-src 'self'");
    expect(page.headers['x-content-type-options']).toBe('nosniff');

    expect((await app.inject('/api/nope')).statusCode).toBe(404);
  });
});
