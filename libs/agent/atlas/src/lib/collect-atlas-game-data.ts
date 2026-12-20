import { Redis } from 'ioredis';

import { AGENT_GAME_TYPES, type GameDataPlayer, type GameDataSnapshot, type GameDataTribe } from '@supremegaming/agent/core';
import { scanHash, scanKeys, scanList, type RedisScanClient } from '@supremegaming/utilities/redis';

import { mapPool } from './map-pool';

const ATLAS_READ_CONCURRENCY = 16;

export interface AtlasRedisConfig {
  host: string;
  port: number;
  password?: string;
}

/**
 * Scan the Atlas Redis database and map player and company hashes onto a collect-game-data snapshot.
 */
export async function collectAtlasGameData(config: AtlasRedisConfig, clusterKey: string): Promise<GameDataSnapshot> {
  assertAtlasRedisConfig(config);

  const redis = new Redis({
    host: config.host,
    port: config.port,
    password: config.password,
  });

  try {
    return await collectFromRedis(redis, clusterKey);
  } finally {
    await redis.quit();
  }
}

function assertAtlasRedisConfig(config: AtlasRedisConfig): void {
  if (!config?.host || config.port == null) {
    throw new Error('Atlas Redis host and port are required');
  }
}

async function collectFromRedis(redis: RedisScanClient, clusterKey: string): Promise<GameDataSnapshot> {
  const [playerKeys, clusterKeys, tribeKeys] = await Promise.all([
    scanKeys(redis, 'playerinfo:*'),
    scanKeys(redis, 'cluster:*'),
    scanKeys(redis, 'tribedata:*'),
  ]);

  const clusterServers = await loadClusterServers(redis, clusterKeys);
  const [players, tribes] = await Promise.all([
    collectPlayers(redis, playerKeys, clusterServers),
    collectTribes(redis, tribeKeys),
  ]);

  return {
    game: AGENT_GAME_TYPES.ATLAS,
    clusterKey,
    collectedAt: new Date().toISOString(),
    players,
    tribes,
  };
}

async function loadClusterServers(redis: RedisScanClient, clusterKeys: string[]): Promise<Map<string, string>> {
  const servers = new Map<string, string>();
  const hashes = await mapPool(clusterKeys, ATLAS_READ_CONCURRENCY, (key) => scanHash(redis, key));

  for (const hash of hashes) {
    if (!hash.ServerId || hash.Port == null || hash.Port === '') {
      continue;
    }

    servers.set(hash.ServerId, String(hash.Port));
  }

  return servers;
}

async function collectPlayers(
  redis: RedisScanClient,
  playerKeys: string[],
  clusterServers: Map<string, string>
): Promise<GameDataPlayer[]> {
  const mapped = await mapPool(playerKeys, ATLAS_READ_CONCURRENCY, async (key) => {
    const info = await scanHash(redis, key);

    if (Object.keys(info).length === 0) {
      return undefined;
    }

    return mapPlayer(redis, info, clusterServers);
  });

  return mapped.filter((player): player is GameDataPlayer => player != null);
}

async function mapPlayer(
  redis: RedisScanClient,
  info: Record<string, string>,
  clusterServers: Map<string, string>
): Promise<GameDataPlayer | undefined> {
  const playerId = parseIntegerId(info.PlayerId);

  if (playerId == null || playerId <= 0) {
    return undefined;
  }

  const player: GameDataPlayer = {
    playerId,
    characterName: info.PlayerName,
    tribeId: parsePlayerTribeId(info.TribeID),
  };

  const fileUpdated = toFileUpdated(info.LastOnlineAt);

  if (fileUpdated) {
    player.fileUpdated = fileUpdated;
  }

  const steamId = await redis.get(`PlayerDataId:${playerId}`);

  if (!steamId) {
    return player;
  }

  player.steamId = steamId;

  const serverInfo = await scanHash(redis, `playerserverinfo:${steamId}`);
  const currentServerId = serverInfo.CurrentServerId;
  const hostPort = currentServerId ? clusterServers.get(currentServerId) : undefined;

  if (hostPort) {
    player.hostPort = hostPort;
  }

  return player;
}

async function collectTribes(redis: RedisScanClient, tribeKeys: string[]): Promise<GameDataTribe[]> {
  const mapped = await mapPool(tribeKeys, ATLAS_READ_CONCURRENCY, async (key) => {
    const hash = await scanHash(redis, key);
    const tribeId = parseIntegerId(hash.TribeID);

    if (tribeId == null || tribeId <= 0) {
      return undefined;
    }

    const tribe: GameDataTribe = {
      tribeId,
      name: hash.TribeName,
      tribeLogs: await scanList(redis, `tribedata.logs:${tribeId}`),
    };

    const ownerId = parseIntegerId(hash.TribeOwnerPlayerDataID);

    if (ownerId != null && ownerId > 0) {
      tribe.ownerId = ownerId;
    }

    return tribe;
  });

  return mapped.filter((tribe): tribe is GameDataTribe => tribe != null);
}

function parsePlayerTribeId(value: string | undefined): number | null {
  const tribeId = parseIntegerId(value);

  if (tribeId == null || tribeId <= 0) {
    return null;
  }

  return tribeId;
}

function parseIntegerId(value: string | undefined): number | undefined {
  if (value == null || value === '') {
    return undefined;
  }

  if (!/^-?\d+$/.test(value)) {
    return undefined;
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed)) {
    return undefined;
  }

  return parsed;
}

function toFileUpdated(lastOnlineAt: string | undefined): string | undefined {
  const unixSeconds = parseIntegerId(lastOnlineAt);

  if (unixSeconds == null) {
    return undefined;
  }

  return new Date(unixSeconds * 1000).toISOString();
}
