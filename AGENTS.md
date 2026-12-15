# AGENTS.md

## What this repo is

Quick Quiz: a self-hosted live quiz. A Host runs a Game on a big screen; Teams join from their phones with a Game Code and answer on answer pads. TypeScript monorepo (Vue 3 web app + Node/Socket.IO server), shipped as one Docker image.

## Setup and commands

| Task                       | Command                                                                                                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install / first-time setup | Node 26 (`.nvmrc`) and pnpm 12 (`packageManager`), then `pnpm install`                                                                                                       |
| Run locally (no Docker)    | `pnpm dev`: web app on http://localhost:5173 (also on your LAN, so phones can join), game server on :3000 behind Vite's proxy                                                |
| Test (all)                 | `pnpm test` (Vitest across all workspaces), `pnpm test:coverage` for coverage                                                                                                |
| Test (one file)            | `pnpm vitest run packages/game/src/game-code.test.ts`                                                                                                                        |
| Lint / format              | `pnpm lint`, `pnpm format` (write) / `pnpm format:check`                                                                                                                     |
| Typecheck / build          | `pnpm typecheck`, `pnpm build`                                                                                                                                               |
| Storybook                  | `pnpm storybook` (http://localhost:6006)                                                                                                                                     |
| Story tests (a11y)         | `pnpm --filter @quick-quiz/web test:storybook` (needs `playwright install chromium` once)                                                                                    |
| End-to-end (real browsers) | `docker build -t quick-quiz:local . && docker run --rm -p 3000:3000 quick-quiz:local`, then `pnpm e2e` (or `E2E_BASE_URL=http://localhost:5173 pnpm e2e` against `pnpm dev`) |
| Everything CI runs         | `pnpm check`                                                                                                                                                                 |

Workspaces: `apps/web` (Vue app), `apps/server` (Fastify + Socket.IO; integration tests use real Socket.IO clients) and `packages/game` (rules + protocol). Packages export TypeScript source directly (no build step), and Node 26 runs `.ts` files natively, so relative imports use the `.ts` extension.

If a command needs credentials, say which env var, never the value.

## Where things are

- Tickets: GitHub issues on `elistone/quick_quiz`
- Glossary: `GLOSSARY.md`. Use its terms in code, UI copy and docs (Team, not "player"; Buzz Sound, not "buzzer").
- Decisions: `docs/adr/`. Read them before changing architecture.
- Specs (agreed behaviour per feature): `docs/specs/`. Build to them; change the spec in the same PR if behaviour changes.
- Legacy behaviour and v1 backlog: `docs/legacy-feature-inventory.md`
- Legacy code (reference only, never merge): branch `v0.2.x` here, and branch `v0.1.x` of the private repo `elistone/quick_quiz_beta`
- Default branch is `v1.x`. `master` is legacy.

## Team standards (short form)

Full version: https://github.com/uselagoon/enterprise-engineering-dev-kit/blob/main/STANDARDS.md (local copy at `~/enterprise-engineering-dev-kit/STANDARDS.md` if the kit is installed).

- Work on a feature branch (`<type>/<short-description>`). Never commit to the default branch.
- Small commits; imperative first line; body says why. Use Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`), because release-please builds versions and the changelog from them.
- PRs use the template. Evidence is labelled _Ran_, _Read_, or _Not available_. Never invent output.
- Don't push, open PRs, merge or deploy unless the human asks.
- **Agents change code, not production.** Read production for diagnostics only. No direct writes. Never test with real customer data.
- **Secrets:** never in code, commits, or chat. Use env vars. If a credential step is needed, ask the human to run it.
- Changes touching auth, tokens, permissions, external APIs or CI/CD get a security review before human review.
- Scratch files and handoffs go in `.scratch/`, which is git-ignored.

## Repo-specific rules

- **The server owns game state** ([ADR-0001](docs/adr/0001-self-hosted-socketio-server-authoritative.md)). Clients send intents and never decide scores, timers or locks.
- **The protocol is a contract** (`packages/game/src/protocol.ts`). Bump `PROTOCOL_VERSION` on any breaking change.
- **Game rules live in `packages/game`** as plain TypeScript with no UI or network code, so they can be unit-tested directly.
- **The image is self-contained** ([ADR-0003](docs/adr/0003-self-contained-image.md)). No CDN assets, hosted services or analytics. Bundle fonts and icons.
- **Single instance** ([ADR-0002](docs/adr/0002-single-instance-sqlite-in-memory-games.md)). Don't add anything that assumes several replicas.
- **Releases:** merge Conventional Commits into `v1.x`; release-please keeps a release PR open. Merging it tags the version and publishes the image. Never hand-edit `CHANGELOG.md`, versions or `.release-please-manifest.json`.
- **Dependencies:** pin exact versions, and get human sign-off before adding or upgrading one.
- **No copyrighted media in the repo.** Buzz Sounds are uploaded by the Admin at runtime.
- **Accessibility target is WCAG 2.2 AA.** Every UI component has a Storybook story; story tests fail on axe violations in both themes.
- **Style with semantic tokens only** (`bg-surface`, `text-fg`, `bg-accent`… from `apps/web/src/styles/main.css`), never raw palette colours, so dark mode comes for free.
