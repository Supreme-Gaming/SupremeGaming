# agent-atlas

Atlas Redis game-data collection for the host agent (`@supremegaming/agent/atlas`). This library scans the centralized Atlas Redis database and maps player and company hashes onto the collect-game-data snapshot.

The process shell is `apps/supreme-host-agent-node`. Collection runtime, cluster election, and upload live in [`@supremegaming/agent/host`](../host/README.md). Snapshot types live in [`@supremegaming/agent/core`](../core/README.md). Redis SCAN/HSCAN/LRANGE walks live in [`@supremegaming/utilities/redis`](../../utilities/redis/README.md).

## Public API

```ts
import { collectAtlasGameData, type AtlasRedisConfig } from '@supremegaming/agent/atlas';

const snapshot = await collectAtlasGameData({ host: '127.0.0.1', port: 6379, password: 'secret' }, 'cluster-a');
```

`collectAtlasGameData(config, clusterKey)` connects with ioredis, reads the cluster, and returns a `GameDataSnapshot` with `game: 'atlas'`. Missing Redis `host` or `port` throws.

## Redis mapping

| Snapshot field  | Source                                                                             |
| --------------- | ---------------------------------------------------------------------------------- |
| `playerId`      | `playerinfo:*` `PlayerId`                                                          |
| `characterName` | `playerinfo:*` `PlayerName`                                                        |
| `tribeId`       | `playerinfo:*` `TribeID` (`null` when missing, invalid, or `0`)                    |
| `fileUpdated`   | `playerinfo:*` `LastOnlineAt` unix seconds × 1000 as ISO-8601                      |
| `steamId`       | `GET PlayerDataId:{playerId}`                                                      |
| `hostPort`      | `cluster:*` `Port` for the player's `playerserverinfo:{steamId}` `CurrentServerId` |
| tribe `tribeId` | `tribedata:*` `TribeID`                                                            |
| tribe `name`    | `tribedata:*` `TribeName`                                                          |
| tribe `ownerId` | `tribedata:*` `TribeOwnerPlayerDataID`                                             |
| tribe `tribeLogs` | `LRANGE tribedata.logs:{tribeId}` in Redis list order                            |

`steamId` stays the `PlayerDataId` value. `playerserverinfo` is used only for the current server. `PlayMap` is not stored; ingest resolves the grid server from `hostPort`.

Every `playerinfo` character with a positive integer `PlayerId` is collected. `steamId` is omitted when `PlayerDataId` is missing. `hostPort` is omitted when Steam, `CurrentServerId`, or a matching cluster server is missing. Empty `playerinfo` hashes and non-integer `PlayerId` values are skipped. Tribes with a missing or non-integer `TribeID` are skipped. Tribe logs are the Redis list strings as stored, including the JSON payload. A missing log list becomes `[]`.

SCAN and HSCAN iterate until the cursor returns to `0`. `COUNT` is a hint, empty MATCH pages continue, and every hash field is read. LRANGE walks the list in pages until a short page. Independent keys are read with bounded concurrency.

## Running unit tests

Run `nx test agent-atlas` to execute the unit tests via [Jest](https://jestjs.io). Redis collection tests use `FakeRedis` from [`@supremegaming/utilities/redis/testing`](../../utilities/redis/README.md).
