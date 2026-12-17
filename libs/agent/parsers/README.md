# agent-parsers

Game-data parsers for the host agent (`@supremegaming/agent/parsers`). The public entry is `parseGameData(serverDirectory, game)`. Each game is a file under `src/lib` and is registered from `parse-game-data.ts`.

The process shell is `apps/supreme-host-agent-node`. It calls this library from the collect-game-data worker thread.

## Running unit tests

Run `nx test agent-parsers` to execute the unit tests via [Jest](https://jestjs.io).
