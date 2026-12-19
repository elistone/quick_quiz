import { existsSync } from 'node:fs';
import { join } from 'node:path';
import fastifyStatic from '@fastify/static';
import { PROTOCOL_VERSION } from '@quick-quiz/game';
import Fastify, { type FastifyServerOptions } from 'fastify';
import { GameRegistry } from './game-registry.ts';
import { attachRealtime } from './realtime.ts';

export interface ServerOptions {
  /** Built web app to serve (apps/web/dist). Omit in dev, where Vite serves it. */
  staticDir?: string | undefined;
  version?: string;
  allowedOrigins?: string[];
  /** How many of your own reverse proxies sit in front; see RealtimeOptions. */
  trustedProxies?: number;
  maxGamesPerAddress?: number;
  rateLimit?: { max: number; windowMs: number };
  logger?: FastifyServerOptions['logger'];
  now?: () => number;
  sweepIntervalMs?: number;
  /** Replaces setTimeout for Question timers (tests). */
  schedule?: (callback: () => void, delayMs: number) => () => void;
}

/**
 * Security headers for the served web app. Everything is same-origin (ADR-0003),
 * so the policy can be strict; inline styles are allowed for Vue/Reka style bindings.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

export async function buildServer(options: ServerOptions = {}) {
  const app = Fastify({ logger: options.logger ?? false });
  const registry = new GameRegistry();

  const realtime = attachRealtime(app.server, {
    registry,
    now: options.now ?? Date.now,
    log: app.log,
    allowedOrigins: options.allowedOrigins ?? [],
    trustedProxies: options.trustedProxies ?? 0,
    maxGamesPerAddress: options.maxGamesPerAddress ?? 5,
    rateLimit: options.rateLimit ?? { max: 30, windowMs: 10_000 },
    sweepIntervalMs: options.sweepIntervalMs ?? 60_000,
    ...(options.schedule && { schedule: options.schedule }),
  });
  app.addHook('onClose', async () => {
    await realtime.close();
  });

  app.addHook('onSend', async (_request, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  });

  // Polled every 30 s by the container healthcheck; only log it when something is wrong.
  app.get('/healthz', { logLevel: 'warn' }, () => ({ status: 'ok' }));
  app.get('/api/info', () => ({
    name: 'Quick Quiz',
    version: options.version ?? 'dev',
    protocolVersion: PROTOCOL_VERSION,
  }));

  const { staticDir } = options;
  if (staticDir && existsSync(join(staticDir, 'index.html'))) {
    await app.register(fastifyStatic, {
      root: staticDir,
      wildcard: false,
      setHeaders: (reply, path) => {
        // Vite fingerprints everything under /assets, so it can be cached forever.
        reply.header(
          'Cache-Control',
          path.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        );
      },
    });
    // Client-side routes (/join/BCDF, /host, ...) all load the app shell.
    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && !request.url.startsWith('/api/')) {
        return reply.header('Cache-Control', 'no-cache').sendFile('index.html');
      }
      return reply.code(404).send({ error: 'not-found' });
    });
  }

  return { app, registry, io: realtime.io };
}
