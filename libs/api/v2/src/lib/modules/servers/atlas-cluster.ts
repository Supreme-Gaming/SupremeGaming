import { AGENT_GAME_TYPES } from '@supremegaming/agent/core';

export const ATLAS_GAME = AGENT_GAME_TYPES.ATLAS;

export function isAtlasGame(game: string | undefined): boolean {
  return game === ATLAS_GAME;
}

export function clusterServerIdsByKey(servers: Array<{ _id: unknown; clusterKey?: string }>): Map<string, unknown[]> {
  const idsByKey = new Map<string, unknown[]>();

  for (const server of servers) {
    if (!server.clusterKey) {
      continue;
    }

    const ids = idsByKey.get(server.clusterKey) ?? [];

    ids.push(server._id);
    idsByKey.set(server.clusterKey, ids);
  }

  return idsByKey;
}

export function atlasClusterServerIds(
  game: string | undefined,
  server: { clusterKey?: string } | undefined,
  idsByKey: Map<string, unknown[]>
): unknown[] | undefined {
  if (!isAtlasGame(game) || !server?.clusterKey) {
    return undefined;
  }

  const ids = idsByKey.get(server.clusterKey);

  return ids && ids.length > 0 ? ids : undefined;
}

export function atlasClusterScopeFilter(clusterServerIds: unknown[]): Record<string, unknown> {
  return {
    $or: [{ server: { $in: clusterServerIds } }, { server: null }, { server: { $exists: false } }],
  };
}

export function hasStoredServer(server: unknown): boolean {
  return server != null && String(server) !== '';
}
