import { GameServerPlayer, GameServerTribe, PlayerLookup, TribeLookup } from '@supremegaming/common/interfaces';

export function legacyPlayerToLookup(player: GameServerPlayer, game: string): PlayerLookup {
  const lastOnline = game === 'atlas' ? player.LastOnline || player.FileUpdated : player.FileUpdated || player.LastOnline;

  return {
    id: player.Guid ? player.Guid : String(player.Id),
    serverId: '',
    game,
    mapName: player.PlayMap,
    playerId: player.Id,
    characterName: player.CharacterName,
    playerName: player.SteamName,
    level: player.Level,
    steamId: player.SteamId,
    tribeId: player.TribeId ?? null,
    tribeName: player.TribeName ?? null,
    tribeDocumentId: legacyTribeLinkId(player, game),
    fileUpdated: toIso(lastOnline),
  };
}

export function legacyOnlinePlayerToLookup(player: GameServerPlayer, game: string): PlayerLookup {
  return {
    ...legacyPlayerToLookup(player, game),
    id: '',
    tribeDocumentId: null,
  };
}

export function legacyTribeToLookup(tribe: GameServerTribe, game: string): TribeLookup {
  return {
    id: game === 'atlas' ? String(tribe.Id) : tribe.Guid ? tribe.Guid : String(tribe.Id),
    serverId: '',
    game,
    mapName: tribe.PlayMap,
    tribeId: tribe.Id,
    name: tribe.Name || tribe.TribeName,
    ownerId: tribe.OwnerId,
    fileUpdated: toIso(tribe.FileUpdated),
    members: (tribe.Members ?? []).map((member) => legacyPlayerToLookup(member, game)),
  };
}

function legacyTribeLinkId(player: GameServerPlayer, game: string): string | null {
  if (game === 'atlas') {
    return player.TribeId != null ? String(player.TribeId) : null;
  }

  if (player.TribeGuid) {
    return player.TribeGuid;
  }

  return player.TribeId != null ? String(player.TribeId) : null;
}

function toIso(value: number): string | undefined {
  if (!value) {
    return undefined;
  }

  return new Date(value).toISOString();
}
