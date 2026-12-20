# api-v2

NestJS modules for the v2 control plane: hosts, agents (machine auth), servers, and (optional) user auth.

Host agents are not exposed on the public internet. The UI issues commands over REST/SSE on this API; this library pushes them to a connected agent on Socket.IO namespace `/hosts`.

## Supported games

`game` on a server, player, or tribe is one of these strings. The values are `AGENT_GAME_TYPES` in [`@supremegaming/agent/core`](../agent/core/src/lib/protocol.ts).

| String         | Game                   |
| -------------- | ---------------------- |
| `ark-ascended` | ARK: Survival Ascended |
| `ark-evolved`  | ARK: Survival Evolved  |
| `atlas`        | Atlas                  |

## Host / agent command delivery

`HostsModule` owns both the public HTTP surface and the private agent socket.

```
UI --HTTP--> HostsController --emit "command"--> room agent:{agentId}
UI <--SSE--- AgentCommandsService <--"command:progress"-- agent
```

### REST (UI → API)

Base path is the app global prefix, usually `/api`.

| Method | Path                                         | Behavior                                                                                                                                                           |
| ------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST` | `/hosts/:agentId/commands`                   | Dispatch a command. **202** with `{ requestId, agentId, type, result }`. Query `wait=true` holds until a terminal status (default 30s, override with `timeoutMs`). |
| `GET`  | `/hosts/:agentId/commands/:requestId`        | Latest progress snapshot                                                                                                                                           |
| `GET`  | `/hosts/:agentId/commands/:requestId/events` | SSE stream of progress (replays current snapshot, completes on terminal status)                                                                                    |

Body for `POST`:

```json
{ "type": "list-directory", "payload": { "path": "/home/steam" } }
```

If the agent id is unknown → **404**. If it is known but has no live socket → **503** `{ error: "agent_offline" }`. Commands are not queued while offline.

### Socket.IO (API → agent)

`HostsGateway` (`namespace: '/hosts'`):

- Handshake auth: `{ token, agentId }` (machine JWT). Connected sockets join room `agent:{agentId}`.
- Existing presence events: `register` / `registered`, `heartbeat` / `heartbeat-ack`.
- Command events (shared with `@supremegaming/agent/core`): `command` to the agent, `command:progress` back. Progress is attributed from `socket.data.agentId`, not from the payload, so one agent cannot complete another's request.

`AgentSocketBridge` holds the Socket.IO `Server` so REST code can `emit` without a circular gateway dependency. In-flight commands are tracked in memory on `AgentCommandsService` (cleared a few minutes after completion).

Shared types live in [`@supremegaming/agent/core`](../agent/core/README.md). Adding a new command is a new `type` string here plus a handler registration in the host agent.

Job control commands (`run-job`, `cancel-job`) use this same channel. Game-data snapshots are **not** sent over Socket.IO (1MB limit, ephemeral progress). The agent POSTs them to the ingest endpoint below.

### Game-data ingest (agent → API)

| Method | Path                              | Auth                                                 | Behavior                                                                                                                                                       |
| ------ | --------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST` | `/servers/:id/game-data`          | Machine JWT (`Authorization: Bearer <access token>`) | Verify the token `agentId` owns that game server, then upsert `players` and `tribes` for ARK. Atlas snapshots are rejected.                                  |
| `POST` | `/clusters/:clusterKey/game-data` | Machine JWT (`Authorization: Bearer <access token>`) | Verify the token `agentId` owns a host with at least one `game: 'atlas'` server for that `clusterKey`, then upsert Atlas players and tribes across the cluster |

Body: `{ game, collectedAt, players[], tribes[] }` (flattened — no nested `Tribe.Players` / `Player.Tribe` cycles). ARK unique keys are `(server, playerId)` and `(server, tribeId)` among rows with a stored server. On API startup, [`syncMongoIndexes`](../../utilities/mongo/README.md) drops indexes that no longer match the schemas and creates missing ones, including replacing the old non-partial unique indexes `server_1_playerId_1` and `server_1_tribeId_1`. Atlas cluster ingest requires `game: 'atlas'`. If the body includes `clusterKey` and it differs from the URL `clusterKey`, ingest returns **400**. An omitted body `clusterKey` uses the URL key. Atlas players with `hostPort` (Redis Host) resolve to a cluster `game_servers` row whose `port` matches and store that grid as `server`. Players without `hostPort` are still stored: a new row keeps `server: null`, and an existing cluster row keeps its last known `server`. Unmatched `hostPort` values are skipped without failing the batch. Atlas players and tribes store `clusterKey` and are matched by `game: 'atlas'` + `clusterKey` + `playerId` / `tribeId`, then updated in place or inserted; `server` moves with the player when the grid changes. Atlas unique keys are `(clusterKey, playerId)` and `(clusterKey, tribeId)`. `tribe.server` comes from the owner's current placed player, or from any placed cluster member with that `tribeId`. When no placed member exists, the tribe keeps its last known `server` or stores `server: null`. `hostPort` is not stored. Absent rows stay in place. The agent splits a snapshot into batches that stay under the 25mb JSON limit and share `collectedAt`. Each batch upserts only the records it contains. The limit is set in `data-api-nest` `useBodyParser` so tribe-log snapshots are not rejected at Express's default 100kb.

Atlas grid servers are `game_servers` rows with `game: 'atlas'`. `port` is Redis Host. `mapName` is the grid cell (`B3`, `F6`). Optional `clusterKey`, `atlasRedisHost`, `atlasRedisPort`, and `atlasRedisPassword` live on the game server. Public GET/response DTOs expose `clusterKey` and omit Redis host, port, and password. Create and update accept the Redis fields. `clusterKey` cannot contain `:`. Agents receive the lean game server documents, including Redis config, on the `configuration` event.

Host configuration stays live: create / update / delete of a game server re-emits the `configuration` event to the host’s connected agent (`agent:{agentId}`) so `shouldProcess` and `serverDirectory` take effect without a reconnect.

`game` in the body is a [supported game](#supported-games) string.

### Player and tribe lookup

Public search for explorer and donation recipient lookups. These routes have no auth.

| Method | Path           | Behavior                                                                                                       |
| ------ | -------------- | -------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/players/:id` | One player by the `id` returned from search. Unknown ids are 404.                                              |
| `GET`  | `/players`     | Players matching the query fields below. `game` alone lists a page of that game. `game` is optional.            |
| `GET`  | `/tribes/:id`  | One tribe by the `id` returned from search, including `members`. Unknown ids are 404. Tribe logs are omitted.  |
| `GET`  | `/tribes`      | Tribes matching the query fields below. `game` alone lists a page of that game. Tribe logs are omitted.        |

`game` filters by a [supported game](#supported-games). It is optional on player search and required on tribe search. String fields are case-insensitive substrings, trimmed, and at most 80 characters. Each search returns at most 50 rows. Players are ordered by `fileUpdated` descending.

Query fields use the same names as the stored player and tribe documents. A dotted field joins that relation and keeps only rows that match, so a character-name search does not look up tribes or servers until after the 50-row limit, when the response fills in `tribeName`, `mapName`, and `port`.

| Query field      | Applies to | Match                                                                                                                                              |
| ---------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `characterName`  | players    | `characterName`                                                                                                                                    |
| `playerName`     | players    | `playerName`                                                                                                                                       |
| `steamId`        | players    | `steamId`                                                                                                                                          |
| `eosId`          | players    | `eosId`                                                                                                                                            |
| `playerId`       | players    | `playerId`, exact integer                                                                                                                          |
| `tribe.name`     | players    | Inner join `tribes` on `server` + `tribeId` for ARK; Atlas joins `tribeId` + `clusterKey`, then `name` |
| `server.mapName` | both       | Inner join `game_servers` on `server`, then `mapName`                                                                                              |
| `name`           | tribes     | `name`                                                                                                                                             |
| `tribeId`        | tribes     | `tribeId`, exact integer                                                                                                                           |

Several fields are combined with AND. `tribe.name=Alpha` and `server.mapName=TheIsland` are nested query keys.

A player row includes `mapName` and `port` from its current game server and `tribeName` from the joined tribe. ARK joins that tribe on `server` + `tribeId`. Atlas companies span grids, so the tribe join uses `tribeId` + `clusterKey`, including Atlas rows with no current `server`. Tribe members and member counts follow the same rule: ARK stays on `server` + `tribeId`, Atlas loads players with that `tribeId` and `clusterKey`. `tribeDocumentId` is that tribe's document id, or null when the player has no tribe. A player with no tribe stores `tribeId: null`, and the response `tribeName` is null. Tribe `ownerId` is the member `playerId` of the owner. The in-game tribe id from ark-files (`id`) is stored as `tribeId`; lookup `id` is the document id.

## Running unit tests

Run `nx test api-v2` to execute the unit tests via [Jest](https://jestjs.io).
