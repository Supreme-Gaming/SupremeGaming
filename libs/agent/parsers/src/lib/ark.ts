import { AGENT_GAME_TYPES, type GameDataPlayer, type GameDataSnapshot, type GameDataTribe } from '@supremegaming/agent/core';
import ArkFiles from '@supremegaming/ark-files';

type ArkPlayerRecord = Omit<Partial<GameDataPlayer>, 'steamId' | 'tribeId'> & {
  tribe?: unknown;
  steamId?: string | number;
  tribeId?: number | null;
};

type ArkTribeRecord = Omit<Partial<GameDataTribe>, 'tribeId'> & {
  players?: unknown;
  id?: number | null;
};

type ArkBinaryFormats = { ASE: string; ASA: string };

type ArkFilesConstructor = {
  new (arkServerDir: string, refreshInterval?: number | null, format?: string, absolutePath?: boolean): {
    getPlayers(): unknown[];
    getTribes(): unknown[];
  };
  ArkBinaryFormats: ArkBinaryFormats;
};

function loadArkFiles(): ArkFilesConstructor {
  return ArkFiles as unknown as ArkFilesConstructor;
}

export function flattenArkPlayer(player: ArkPlayerRecord): GameDataPlayer {
  return {
    playerName: player.playerName ?? '',
    level: player.level ?? 0,
    totalEngramPoints: player.totalEngramPoints ?? 0,
    characterName: player.characterName ?? '',
    tribeId: player.tribeId ?? null,
    eosId: player.eosId,
    steamId: player.steamId != null ? String(player.steamId) : undefined,
    playerId: player.playerId ?? 0,
    fileCreated: player.fileCreated ?? '',
    fileUpdated: player.fileUpdated ?? '',
  };
}

export function flattenArkTribe(tribe: ArkTribeRecord): GameDataTribe {
  return {
    name: tribe.name ?? '',
    ownerId: tribe.ownerId ?? 0,
    tribeId: tribe.id ?? 0,
    tribeLogs: tribe.tribeLogs ?? [],
    tribeMemberNames: tribe.tribeMemberNames ?? [],
    fileCreated: tribe.fileCreated ?? '',
    fileUpdated: tribe.fileUpdated ?? '',
  };
}

export function arkBinaryFormatForGame(game: string, formats: ArkBinaryFormats): string {
  switch (game) {
    case AGENT_GAME_TYPES.ARK_ASCENDED:
      return formats.ASA;
    case AGENT_GAME_TYPES.ARK_EVOLVED:
      return formats.ASE;
    default:
      throw new Error(`Unsupported ARK game '${game}'`);
  }
}

export function parseArkGameData(serverDirectory: string, game: string): GameDataSnapshot {
  const ArkFilesCtor = loadArkFiles();
  const { ArkBinaryFormats } = ArkFilesCtor;
  const arkFiles = new ArkFilesCtor(serverDirectory, 0, arkBinaryFormatForGame(game, ArkBinaryFormats), true);
  const players = ((arkFiles.getPlayers() as ArkPlayerRecord[]) ?? []).map(flattenArkPlayer);
  const tribes = ((arkFiles.getTribes() as ArkTribeRecord[]) ?? []).map(flattenArkTribe);

  console.log(`Received ${players.length} players and ${tribes.length} tribes`);

  return {
    game,
    collectedAt: new Date().toISOString(),
    players,
    tribes,
  };
}
