# agent-host

Host-process runtime (`@supremegaming/agent/host`): command dispatcher, BullMQ jobs, heartbeat, and credentials.

The process shell is `apps/supreme-host-agent-node`. Shared protocol types live in [`@supremegaming/agent/core`](../core/README.md). Game-data parsers live in [`@supremegaming/agent/parsers`](../parsers/README.md). Atlas Redis collection lives in [`@supremegaming/agent/atlas`](../atlas/README.md).

## Atlas clusters

Atlas game servers are not scraped from host disk. `JobManager` skips local collect schedulers for `game: 'atlas'`. Eligible Atlas servers need `shouldProcess`, `clusterKey`, `atlasRedisHost`, and `atlasRedisPort`.

Every Atlas host can reach the BullMQ Redis used for coordination. Agents elect one scraper per `clusterKey` with lock `atlas-cluster-leader__{clusterKey}`. The leader runs queue `atlas-cluster-jobs__{clusterKey}`, collects from that cluster's Atlas Redis, and POSTs `/clusters/:clusterKey/game-data`. If the leader stops refreshing the lock, another cluster agent takes over. Non-leader agents still handle host commands such as `list-directory`. A `clusterKey` that contains `:` is ineligible. Cancelling an on-demand Atlas collect rejects the waiter and stops an in-flight collect from uploading. When this host drops a cluster it led, it removes the cluster job scheduler.

Scheduled collect still uses `GAME_DATA_INTERVAL_MS` (default 5 minutes). On-demand Atlas `waitUntilFinished` uses a dedicated collect timeout, `GAME_DATA_COLLECT_TIMEOUT_MS` (default 15 minutes / `900000`), so a large Redis walk can finish after the schedule interval. Failed jobs stay in Redis (`removeOnFail` age 24h / count 100) and Atlas cluster worker failures are logged with cluster key, job id, and error message.

`AgentCredentialManager` stores `credentials.json` under `~/.sg-agent` unless the shell passes a directory. The Windows exe uses `%ProgramData%\SupremeGaming\agent`.

## Tests

```bash
nx test agent-host
```
