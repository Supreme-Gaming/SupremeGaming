import { AGENT_GAME_TYPES, type GameDataSnapshot } from '@supremegaming/agent/core';

import { parseArkGameData } from './ark';

const ARK_GAMES = new Set<string>([AGENT_GAME_TYPES.ARK_ASCENDED, AGENT_GAME_TYPES.ARK_EVOLVED]);

export function parseGameData(serverDirectory: string, game: string): GameDataSnapshot {
  if (ARK_GAMES.has(game)) {
    return parseArkGameData(serverDirectory, game);
  }

  throw new Error(`Unsupported game '${game}'`);
}
