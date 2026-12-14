---
status: accepted
---

# One instance per deployment: live games in memory, persistent data in SQLite

A Quick Quiz deployment runs as **one container**. Live Game state stays in the server's memory. Data that has to survive a restart (Admin settings, the Buzz Sound library and later saved Quizzes) lives in a SQLite file, with uploaded files next to it on a mounted `/data` volume. Games are short-lived (they end when the Host ends them or after 2 hours idle) and a deployment serves one room or a small group, so a database server, object storage and a shared state layer would add moving parts for no real benefit.

## Considered Options

- **Postgres + S3-style object storage + Redis adapter for Socket.IO**: allows several instances and zero-downtime deploys, but makes running it far heavier for a pub or office quiz.

## Consequences

- You **cannot scale horizontally** without first revisiting this ADR: two replicas would each hold different games, and SQLite does not support writes from several replicas.
- A restart or redeploy **ends any live Games**. Teams and Hosts reconnect, but in-progress Games are lost. Deploy between quizzes.
- Back up the `/data` volume; it holds everything persistent.
