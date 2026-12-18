import { GameServer } from '../servers/schemas/game-server.schema';
import { GameServerPlayer } from '../servers/schemas/game-server-player.schema';

export type StoredPlayerFields = Pick<
  GameServerPlayer,
  'game' | 'playerId' | 'characterName' | 'playerName' | 'level' | 'steamId' | 'eosId' | 'tribeId' | 'fileUpdated'
>;

export interface PlayerLookup extends StoredPlayerFields {
  id: string;
  serverId: string;
  mapName?: string;
  port?: number;
  tribeName: string | null;
}

export interface PlayerLookupDocument extends StoredPlayerFields {
  _id: unknown;
  server: unknown;
}

export function toPlayerLookup(
  player: PlayerLookupDocument,
  server: Pick<GameServer, 'map_name' | 'port'> | undefined,
  tribeName: string | undefined
): PlayerLookup {
  return {
    id: String(player._id),
    serverId: String(player.server),
    game: player.game,
    mapName: server?.map_name,
    port: server?.port,
    playerId: player.playerId,
    characterName: player.characterName,
    playerName: player.playerName,
    level: player.level,
    steamId: player.steamId,
    eosId: player.eosId,
    tribeId: player.tribeId,
    tribeName: tribeName ?? null,
    fileUpdated: player.fileUpdated,
  };
}
