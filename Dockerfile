# syntax=docker/dockerfile:1
# Quick Quiz: one self-contained image (ADR-0003). The server runs its TypeScript
# directly on Node 26 and serves the built web app; persistent data lives in /data.

ARG NODE_IMAGE=node:26.15.0-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e

FROM ${NODE_IMAGE} AS base
RUN npm install --global --ignore-scripts pnpm@12.29.0
WORKDIR /app
# Every workspace manifest, so the frozen lockfile matches exactly.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/server/package.json apps/server/
COPY packages/game/package.json packages/game/
COPY e2e/package.json e2e/

FROM base AS build
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter "@quick-quiz/web..."
COPY . .
RUN pnpm --filter @quick-quiz/web build

FROM base AS prod-deps
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --prod --filter "@quick-quiz/server..."

FROM ${NODE_IMAGE} AS runtime
ARG VERSION=dev
LABEL org.opencontainers.image.title="Quick Quiz" \
      org.opencontainers.image.description="Self-hosted live quiz: a Host runs a Game, Teams join from their phones." \
      org.opencontainers.image.source="https://github.com/elistone/quick_quiz" \
      org.opencontainers.image.licenses="GPL-3.0-only" \
      org.opencontainers.image.version="${VERSION}"
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    QQ_STATIC_DIR=/app/apps/web/dist \
    QQ_VERSION=${VERSION}
WORKDIR /app
# pnpm's node_modules are symlinks into /app/node_modules/.pnpm; copying the tree keeps them valid.
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=prod-deps /app/packages/game/node_modules ./packages/game/node_modules
COPY package.json ./
COPY packages/game/package.json packages/game/
COPY packages/game/src packages/game/src
COPY apps/server/package.json apps/server/
COPY apps/server/src apps/server/src
COPY --from=build /app/apps/web/dist apps/web/dist
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/healthz || exit 1
WORKDIR /app/apps/server
CMD ["node", "src/main.ts"]
