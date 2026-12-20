# Quick Quiz

A self-hosted live quiz. A Host runs a Game on a big screen and Teams join from their phones with a short Game Code and answer on their screens. Everything runs from one Docker image with no third-party services.

> **Status:** v1 is being rebuilt from scratch on this branch (`v1.x`). The earlier Vue 2 version lives on the `v0.2.x` branch.

## Run it locally

Needs Node 26 (see `.nvmrc`) and pnpm 12 (see `packageManager` in `package.json`).

> **Coming from pnpm 10?** pnpm 10 can't switch itself to pnpm 12; it fails with `Failed to switch pnpm to v12… ENOEXEC`. Install pnpm 12 directly instead, e.g. `mise use -g node@26.15.0 pnpm@12.29.0` or `npm install -g pnpm@12.29.0`.

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173 and choose **Host a game**. Run `pnpm storybook` to browse the UI components at http://localhost:6006. On a phone on the same Wi-Fi, open `http://<your-computer's-IP>:5173` and join with the Game Code.

## Run it with Docker

```sh
docker run -d -p 3000:3000 -v quick-quiz-data:/data ghcr.io/elistone/quick_quiz:<version>
```

See [docs/self-hosting.md](docs/self-hosting.md) for tags, configuration, reverse proxies and upgrades.

## Play a quiz from a file

On the Host Screen, open **Settings**, choose **Load a quiz** and pick a JSON file. The format is in [docs/specs/quiz-import.md](docs/specs/quiz-import.md#the-file).

## Docs

- Vocabulary: [GLOSSARY.md](GLOSSARY.md)
- Architecture decisions: [docs/adr/](docs/adr/)
- What the legacy versions did, and what v1 keeps: [docs/legacy-feature-inventory.md](docs/legacy-feature-inventory.md)
- Contributing (humans and agents): [AGENTS.md](AGENTS.md)

## License

[GPL-3.0](LICENSE)
