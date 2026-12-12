# agent-host

Host-process runtime (`@supremegaming/agent/host`): command dispatcher, BullMQ jobs, heartbeat, and credentials.

The process shell is `apps/supreme-host-agent-node`. Shared protocol types live in [`@supremegaming/agent/core`](../core/README.md). Game-data parsers live in [`@supremegaming/agent/parsers`](../parsers/README.md).

`AgentCredentialManager` stores `credentials.json` under `~/.sg-agent` unless the shell passes a directory. The Windows exe uses `%ProgramData%\SupremeGaming\agent`.

## Tests

```bash
nx test agent-host
```
