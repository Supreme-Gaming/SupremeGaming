## Supreme Gaming Host Agent

This agent is to be installed on hosts that run supported game servers. It is a **private Socket.IO client** to the Supreme Gaming control plane — not a public HTTP server, and not something to put behind a reverse proxy for the Web UI.

The UI never talks to agents directly. Users issue commands on the API; the API delivers them over the `/hosts` namespace and streams progress back.

```
UI --REST/SSE--> API control plane --Socket.IO /hosts--> this agent
                                        |
                                        +-- HTTP POST /api/servers/:id/game-data --> API --> Mongo
```

## Purpose

The agent's **primary role** is to collect game data (world, player, tribe) from game servers on the host and send it to the control plane.

This first job covers **players and tribes only**. [@supremegaming/ark-files](https://www.npmjs.com/package/@supremegaming/ark-files) does not parse `.ark` world saves.

The process also:

- Registers the host server with the control plane
- Sends regular heartbeats so the control plane knows the host is alive
- Receives commands from the control plane (directory listing, on-demand / cancel game-data jobs)
- Reports command progress and results back over the same socket

## Control-plane channel

After machine auth (REST `POST /agents/register` or token refresh), the process connects to namespace `/hosts` on the API origin. The Engine.IO path follows the `API_URL` prefix (`/api/socket.io` when the URL ends in `/api`) so the handshake uses the same route as REST. Handshake auth is `{ token, agentId }`.

`POST /agents/register` only stores machine credentials. The host document is created when the socket connects and emits `register`.

On connect it emits `register` (hostname + system info) and then heartbeats every 5s via a local BullMQ scheduler. Redis on the host is used for **heartbeat and game-data jobs** (not the control-plane bus).

The control plane also emits `configuration` (on connect, register, and after game-server create / update / delete) so schedule changes apply without a reconnect.

### Game-data jobs

First game type string: **`ark-ascended`** (ARK: Survival Ascended).

A per-server BullMQ scheduler (`host-agent-jobs`, separate from `host-agent-heartbeat`) is upserted when configuration has `game === 'ark-ascended'`, `shouldProcess === true`, and `server_directory` is set. It is removed when those stop matching. Default interval is every 5 minutes (`GAME_DATA_INTERVAL_MS`, default `300000`).

`server_directory` is the absolute path to the save files directory (typically `SavedArks`, or an `AltSaveDirectoryName` folder). Parsing lives in [`@supremegaming/agent/parsers`](../../libs/agent/parsers/README.md). The ARK parser constructs `@supremegaming/ark-files` with `absolutePath: true` so it reads that path as-is instead of appending `ShooterGame/Saved/SavedArks`. Each run is `new ArkFiles(server_directory, 0, ArkBinaryFormats.ASA, true)` (fresh read, ASA binary format). The parse is sync, so it runs in a `worker_thread` and the Socket.IO event loop stays clear.

On-demand: command `run-job` `{ job: 'collect-game-data', serverId }` enqueues immediately (distinct job id from the scheduled `collect-game-data:{serverId}`).

Cancel: command `cancel-job` `{ job: 'collect-game-data', serverId }` removes waiting jobs and aborts a running parse via `worker_thread.terminate()`.

### Persistence

The agent does **not** talk to Mongo. After a successful parse it POSTs:

`POST {API_URL}/servers/:serverId/game-data`  
`Authorization: Bearer <machine access token>`  
Body: `{ game, collectedAt, players[], tribes[] }`

A snapshot that would exceed the API's 25mb JSON limit is posted as several batches that share `collectedAt`. Records are packed in order until the next one would reach that limit. Each batch upserts the players and tribes it contains. Rows that are absent from a batch are left as they are.

Circular `Tribe.Players` / `Player.Tribe` graphs from `@supremegaming/ark-files` are stripped before serialize. Snapshots are **not** sent on `command:progress` (ephemeral, 1MB Socket.IO limit). The socket is for job control and a short upload summary only. The API verifies the token's `agentId` owns that game server, then upserts Mongo.

### Commands

The API emits `command`; this process runs it and emits `command:progress`. Wiring is `attachCommandHandlers` in [`@supremegaming/agent/host`](../../libs/agent/host/README.md).

Lifecycle: `accepted` → `running` (optional percent) → `succeeded` | `failed` | `rejected`.

| `type`           | What it does                                                       |
| ---------------- | ------------------------------------------------------------------ |
| `list-directory` | List a directory (names, types, sizes, mtimes — not file contents) |
| `run-job`        | Enqueue a job immediately. First job: `collect-game-data`          |
| `cancel-job`     | Cancel waiting / running `collect-game-data` for a `serverId`      |

Optional env `AGENT_FS_ROOT`: if set, listings outside that directory are rejected.

To add work such as start/stop/restart, register another handler on the dispatcher — same envelope, no new socket:

```ts
dispatcher.register('start-game-server', handler);
```

Shared types live in [`@supremegaming/agent/core`](../../libs/agent/core/README.md). Dispatcher and host runtime (jobs, command handlers, heartbeat, credentials) live in [`@supremegaming/agent/host`](../../libs/agent/host/README.md). This app is the process shell: env, Redis, Socket.IO connect. HTTP/SSE for the UI live in [`@supremegaming/api/v2`](../../libs/api/v2/README.md).

### Environment

See `.env.sample`. Required: `AGENT_ID`, `API_URL`. First boot also needs `REGISTRATION_TOKEN`. Redis (`REDIS_HOST` / `REDIS_PORT`) is for the local heartbeat scheduler **and** game-data jobs. `GAME_DATA_INTERVAL_MS` (default `300000`) sets the scheduled collect interval.

Windows hosts typically will not have those variables set in the shell. The process accepts the same settings from CLI flags and a JSON file, and still honors environment variables when neither of those provides a key. For each setting, the first value wins:

1. CLI flag (`--agent-id`, `--api-url`, `--redis-host`, `--redis-port`, `--game-data-interval-ms`, `--registration-token`, `--fs-root`, `--config`)
2. JSON config file
3. Environment variable already set (this is how Docker and `nx serve` keep working when no file is present)
4. Defaults for `REDIS_HOST` (`localhost`), `REDIS_PORT` (`6379`), and `GAME_DATA_INTERVAL_MS` (`300000`)

The file is `config.json` (see `config.sample.json`):

```json
{
  "agentId": "host-1",
  "apiUrl": "https://api.example.com/api",
  "redisHost": "127.0.0.1",
  "redisPort": 6379,
  "gameDataIntervalMs": 300000,
  "registrationToken": "<one-time, removed after a successful start>"
}
```

Those fields map onto `AGENT_ID`, `API_URL`, `REDIS_HOST`, `REDIS_PORT`, `GAME_DATA_INTERVAL_MS`, `REGISTRATION_TOKEN`, and `AGENT_FS_ROOT` (`fsRoot`).

Search order for the file:

1. `--config <path>`
2. `config.json` beside the executable (`path.dirname(process.execPath)`, which is the real exe even when the bundle is running from a single-executable virtual filesystem)
3. the data directory

The data directory is `%ProgramData%\SupremeGaming\agent` on Windows and `~/.sg-agent` everywhere else. Refresh tokens are stored there as `credentials.json`. On Linux and in Docker that is still `~/.sg-agent`, matching the image volume. After a successful start, `registrationToken` is removed from the config file that was loaded. Later boots use `credentials.json` only.

### Windows executable

`nx run supreme-host-agent-node:package-win` writes `dist/apps/supreme-host-agent-node/supreme-host-agent.exe`. The target builds the existing esbuild bundle, then injects `main.js` and `ark.worker.js` into a pinned Node 26 win-x64 binary (single executable, `useVfs`). Snapshot and code cache are off so the exe can be produced from Linux. This does not change the Node version used by the rest of the workspace.

On Windows the virtual worker path is `\\.\nul`, and Node then fails the job with `Invalid package config \\.\nul\package.json`. The process copies the embedded `ark.worker.js` asset into the temp directory and starts the thread from that real file.

This Linux workspace cannot run that exe. After packaging, `node dist/apps/supreme-host-agent-node/main.js` with no `AGENT_ID` should exit immediately. Smoke-test the exe on a Windows machine: first boot with a registration token, second boot after that token has been removed from `config.json`, and one `collect-game-data` run so the worker thread loads from the executable.

The exe is unsigned. Windows SmartScreen will warn until it is code-signed.

Install from an elevated PowerShell with [scripts/install-windows.ps1](scripts/install-windows.ps1). It writes `%ProgramData%\SupremeGaming\agent\config.json`, copies the exe under `Program Files`, and registers an auto-start service named `SupremeHostAgent`. Closing the console does not stop the service.

Redis is still a host requirement. Docker and WSL2 need virtualization, which these machines do not have. Run a native Windows Redis (Memurai or another Redis-compatible Windows service) on `127.0.0.1:6379`.

## Agent registration mechanism

This agent will be published as either a docker container image or a binary executable hosted on GitHub as a release.

The UI will provide an installation script that either pulls the container image and runs with defaults + a generated registration token, or downloads the binary and runs the same way.

On registration, the agent sends:

- System information (CPU, RAM, Disk, Network)
- Hostname
- IP address

## Game server management

The control plane sends game-server configuration over the `configuration` event (not the command channel). Fields include:

- Game server type (`ark-ascended` first; others later)
- Public IP (inherited from host or custom)
- Port configuration (game, query, rcon, etc.)
- Server name (optionally auto-discovered from game ini)
- RCON password (optionally auto-discovered from game ini)
- Game server save files directory (`server_directory`; absolute path to `SavedArks` or an alt save folder)
- Whether game data should be parsed and uploaded (`shouldProcess`)
