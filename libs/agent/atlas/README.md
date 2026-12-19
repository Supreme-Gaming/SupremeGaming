# agent-atlas

Atlas Redis game-data collection for the host agent (`@supremegaming/agent/atlas`). This library scans the centralized Atlas Redis database and maps player and company hashes onto the collect-game-data snapshot.

The process shell is `apps/supreme-host-agent-node`. Collection runtime, cluster election, and upload live in [`@supremegaming/agent/host`](../host/README.md).

## Running unit tests

Run `nx test agent-atlas` to execute the unit tests via [Jest](https://jestjs.io).
