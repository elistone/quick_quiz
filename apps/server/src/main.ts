import { resolve } from 'node:path';
import { buildServer } from './app.ts';
import { parseTrustedProxies } from './trusted-proxies.ts';

const port = Number(process.env['PORT'] ?? 3000);
const host = process.env['HOST'] ?? '0.0.0.0';
const staticDir = process.env['QQ_STATIC_DIR'] ? resolve(process.env['QQ_STATIC_DIR']) : undefined;
/** Extra browser origins allowed to connect, e.g. when a reverse proxy rewrites the Host header. */
const allowedOrigins = (process.env['QQ_ALLOWED_ORIGINS'] ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => {
    try {
      return new URL(origin).origin; // "https://quiz.example.org/" -> "https://quiz.example.org"
    } catch {
      throw new Error(`QQ_ALLOWED_ORIGINS has an invalid origin: ${origin}`);
    }
  });
const trustedProxies = parseTrustedProxies(process.env['QQ_TRUST_PROXY']);

const { app } = await buildServer({
  staticDir,
  allowedOrigins,
  trustedProxies,
  version: process.env['QQ_VERSION'] ?? 'dev',
  logger: { level: process.env['LOG_LEVEL'] ?? 'info' },
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, 'shutting down');
    void app.close().then(() => process.exit(0));
  });
}

await app.listen({ port, host });
