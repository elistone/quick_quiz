---
status: accepted
---

# Self-hosted Socket.IO server owns game state, replacing Pusher and Firebase

Earlier versions (quick_quiz_beta `v0.1.x`, quick_quiz `v0.2.x`) sent messages between browsers over Pusher presence channels, used a Firebase Function to authenticate them, and kept the game state in the Host's browser tab. That needed third-party accounts and keys, and meant the host's tab was the only copy of the truth: closing it ended the game, and teams could not be checked against anything. v1 runs its own Node server (Fastify + Socket.IO) inside the release image. The server is the only authority on game state; Host Screens and team devices send intents and render what the server broadcasts.

## Considered Options

- **Keep Pusher + Firebase**: no server to run, but it breaks the self-contained rule ([ADR-0003](./0003-self-contained-image.md)), and the game logic would still live in a browser tab.
- **Raw `ws`**: lighter, but we would have to build reconnection, rooms and acknowledgements ourselves. Phones sleeping mid-quiz is the main realtime risk, and Socket.IO already handles it.

## Consequences

- The message protocol is a versioned contract defined in `packages/game` and checked when a client connects, so a native client (such as the iOS/tvOS app) can join later. Socket.IO has an official Swift client.
- Every game rule (scoring, timers, locking) is enforced on the server, never trusted from a client.
