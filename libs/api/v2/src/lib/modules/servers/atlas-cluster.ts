import { AGENT_GAME_TYPES } from '@supremegaming/agent/core';

export const ATLAS_GAME = AGENT_GAME_TYPES.ATLAS;

export function isAtlasGame(game: string | undefined): boolean {
  return game === ATLAS_GAME;
}

export function atlasRowClusterKey(
  row: { clusterKey?: string; server?: unknown },
  serversById: Map<string, { clusterKey?: string }>
): string | undefined {
  if (row.clusterKey) {
    return row.clusterKey;
  }

  if (!hasStoredServer(row.server)) {
    return undefined;
  }

  return serversById.get(String(row.server))?.clusterKey;
}

export function hasStoredServer(server: unknown): boolean {
  return server != null && String(server) !== '';
}
