import { hasStoredServer } from '../servers/atlas-cluster';
import { GameServer } from '../servers/schemas/game-server.schema';
import { GameServerPlayer } from '../servers/schemas/game-server-player.schema';

export type StoredPlayerFields = Pick<
  GameServerPlayer,
  | 'game'
  | 'playerId'
  | 'characterName'
  | 'playerName'
  | 'level'
  | 'steamId'
  | 'eosId'
  | 'tribeId'
  | 'fileUpdated'
>;

export interface PlayerTribeSummary {
  _id?: unknown;
  name?: string;
}

export interface PlayerLookup extends StoredPlayerFields {
  id: string;
  serverId?: string;
  mapName?: string;
  port?: number;
  tribeName: string | null;
  tribeDocumentId: string | null;
}

export interface PlayerLookupDocument extends StoredPlayerFields {
  _id: unknown;
  server: unknown;
  clusterKey?: string;
}

export function toPlayerLookup(
  player: PlayerLookupDocument,
  server: Pick<GameServer, 'mapName' | 'port'> | undefined,
  tribe: PlayerTribeSummary | undefined
): PlayerLookup {
  return {
    id: String(player._id),
    serverId: hasStoredServer(player.server) ? String(player.server) : undefined,
    game: player.game,
    mapName: server?.mapName,
    port: server?.port,
    playerId: player.playerId,
    characterName: player.characterName,
    playerName: player.playerName,
    level: player.level,
    steamId: player.steamId,
    eosId: player.eosId,
    tribeId: player.tribeId,
    tribeName: tribe?.name ?? null,
    tribeDocumentId: tribe?._id == null ? null : String(tribe._id),
    fileUpdated: player.fileUpdated,
  };
}
