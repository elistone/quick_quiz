# Self-hosting Quick Quiz

Quick Quiz ships as one Docker image that needs no accounts, API keys or outside services ([ADR-0003](adr/0003-self-contained-image.md)).

## Run it

```sh
docker run -d --name quick-quiz -p 3000:3000 -v quick-quiz-data:/data ghcr.io/elistone/quick_quiz:<version>
```

Or use [`compose.yaml`](../compose.yaml). Open `http://<host>:3000`, choose **Host a game**, and Teams join from their phones on the same network (or over the internet if you expose it).

## Image tags

Each GitHub Release publishes `linux/amd64` and `linux/arm64` images to `ghcr.io/elistone/quick_quiz`:

| Release                           | Tags pushed                   |
| --------------------------------- | ----------------------------- |
| Stable, e.g. `1.2.3`              | `1.2.3`, `1.2`, `1`, `latest` |
| Pre-release, e.g. `1.0.0-alpha.3` | `1.0.0-alpha.3` only          |

Pin an exact version in production; `1` follows patch and minor updates.

## Configuration

| Variable             | Default   | Purpose                                                                                        |
| -------------------- | --------- | ---------------------------------------------------------------------------------------------- |
| `PORT`               | `3000`    | Port to listen on                                                                              |
| `HOST`               | `0.0.0.0` | Interface to listen on                                                                         |
| `LOG_LEVEL`          | `info`    | `fatal`, `error`, `warn`, `info`, `debug`                                                      |
| `QQ_TRUST_PROXY`     | `false`   | How many of **your own** reverse proxies are in front: `true` for one, or a number such as `2` |
| `QQ_ALLOWED_ORIGINS` | _(none)_  | Comma-separated extra browser origins allowed to connect, e.g. `https://quiz.example.org`      |

`QQ_STATIC_DIR` and `QQ_VERSION` are set by the image; leave them alone.

## Behind a reverse proxy

Browsers connect over WebSockets at `/socket.io/`, so the proxy must pass upgrades through. The server refuses browser connections whose `Origin` doesn't match the `Host` header (cross-site WebSocket protection), so either forward the original `Host` or list your public origin in `QQ_ALLOWED_ORIGINS`.

nginx example:

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

With that in place, set `QQ_TRUST_PROXY=true`. If two proxies each add to `X-Forwarded-For` (say a CDN in front of nginx), set it to `2`. Only the entries your proxies added are trusted, so clients can't fake an address. Without it, every player appears to come from the proxy's address, and the limit of 5 live Games per address applies to everyone together.

## Data, restarts and upgrades

- Live Games are kept in memory ([ADR-0002](adr/0002-single-instance-sqlite-in-memory-games.md)). **Restarting or upgrading the container ends any Game in progress**, so upgrade between quizzes.
- `/data` is reserved for persistent data (admin settings and Buzz Sounds, coming in later releases). Mount a volume and back it up.
- Run **one** container per deployment. Several replicas would each hold different Games.

## Health and limits

- `GET /healthz` returns `{"status":"ok"}`. The image's own `HEALTHCHECK` uses it.
- `GET /api/info` returns the version and protocol version.
- Built-in limits: 5 live Games per address, 30 requests per 10 seconds per connection, 100 Teams per Game, 500 live Games per instance. Games close after 2 hours idle, or after 15 minutes if nobody has joined.
- The container runs as the unprivileged `node` user.
