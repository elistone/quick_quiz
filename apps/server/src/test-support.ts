/** Test helpers: a real server on a random port and real Socket.IO clients. */
import {
  PROTOCOL_VERSION,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@quick-quiz/game';
import { io as connectClient, type Socket } from 'socket.io-client';
import { afterEach } from 'vitest';
import { buildServer, type ServerOptions } from './app.ts';

export type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const cleanups: (() => Promise<void> | void)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

export async function startServer(options: ServerOptions = {}) {
  const server = await buildServer(options);
  await server.app.listen({ port: 0, host: '127.0.0.1' });
  cleanups.push(() => server.app.close());
  const address = server.app.server.address();
  if (!address || typeof address === 'string') throw new Error('no address');
  return { ...server, url: `http://127.0.0.1:${String(address.port)}` };
}

export function connect(
  url: string,
  {
    auth = { protocolVersion: PROTOCOL_VERSION },
    origin,
    headers = {},
  }: { auth?: object; origin?: string; headers?: Record<string, string> } = {},
): Promise<Client> {
  const socket: Client = connectClient(url, {
    auth,
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
    extraHeaders: { ...headers, ...(origin ? { origin } : {}) },
  });
  cleanups.push(() => void socket.disconnect());
  return new Promise((resolve, reject) => {
    socket.once('connect', () => {
      resolve(socket);
    });
    socket.once('connect_error', reject);
  });
}

export function next<E extends keyof ServerToClientEvents>(
  socket: Client,
  event: E,
): Promise<Parameters<ServerToClientEvents[E]>> {
  return new Promise((resolve) => {
    socket.once(event, ((...args: Parameters<ServerToClientEvents[E]>) => {
      resolve(args);
    }) as never);
  });
}

export async function hostAGame(url: string) {
  const host = await connect(url);
  const created = await host.emitWithAck('host:create');
  if (!created.ok) throw new Error(created.error);
  return { host, ...created };
}

export async function joinAs(url: string, gameCode: string, teamName: string) {
  const team = await connect(url);
  const joined = await team.emitWithAck('team:join', { gameCode, teamName });
  return { team, joined };
}
