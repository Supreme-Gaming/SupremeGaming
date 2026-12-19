import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import {
  atlasClusterScopeFilter,
  atlasClusterServerIds,
  ATLAS_GAME,
  clusterServerIdsByKey,
  hasStoredServer,
  isAtlasGame,
} from '../servers/atlas-cluster';
import { GameServer, GameServerDocument } from '../servers/schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerDocument } from '../servers/schemas/game-server-player.schema';
import {
  GameServerTribe,
  GameServerTribeDocument,
  TRIBE_WITHOUT_LOGS,
  tribeKey,
} from '../servers/schemas/game-server-tribe.schema';
import { PlayerSearchQueryDto } from './dto/player-search-query.dto';
import { PlayerLookup, PlayerLookupDocument, toPlayerLookup } from './player-lookup';
import { buildPlayerSearchPipeline } from './player-search';

interface PlayerSearchRow extends PlayerLookupDocument {
  tribe: Array<{ _id?: unknown; name?: string }>;
  serverInfo: Array<Pick<GameServer, 'mapName' | 'port'>>;
}

@Injectable()
export class PlayersService {
  constructor(
    @InjectModel(GameServer.name) private readonly servers: Model<GameServerDocument>,
    @InjectModel(GameServerPlayer.name) private readonly players: Model<GameServerPlayerDocument>,
    @InjectModel(GameServerTribe.name) private readonly tribes: Model<GameServerTribeDocument>
  ) {}

  public async getById(id: string): Promise<PlayerLookup> {
    const player = await this.players.findById(id).exec();

    if (!player) {
      throw new NotFoundException();
    }

    const [lookup] = await this.lookupsFor([player]);

    return lookup;
  }

  public async search(query: PlayerSearchQueryDto): Promise<PlayerLookup[]> {
    const pipeline = buildPlayerSearchPipeline(
      {
        tribes: this.tribes.collection.collectionName,
        servers: this.servers.collection.collectionName,
      },
      query
    );
    const rows = await this.players.aggregate<PlayerSearchRow>(pipeline).exec();

    return rows.map((row) => toPlayerLookup(row, row.serverInfo[0], row.tribe[0]));
  }

  public async lookupsFor(players: GameServerPlayerDocument[]): Promise<PlayerLookup[]> {
    if (players.length === 0) {
      return [];
    }

    const serverIds = [
      ...new Set(players.filter((player) => hasStoredServer(player.server)).map((player) => String(player.server))),
    ];
    const servers = serverIds.length > 0 ? await this.servers.find({ _id: { $in: serverIds } }).exec() : [];
    const serversById = new Map(servers.map((server) => [String(server._id), server]));
    const atlasPlayers = players.filter((player) => isAtlasGame(player.game));
    const atlasClusterKeys = [
      ...new Set(
        atlasPlayers
          .map((player) => serversById.get(String(player.server))?.clusterKey)
          .filter((clusterKey): clusterKey is string => Boolean(clusterKey))
      ),
    ];
    const hasUnplacedAtlasPlayer = atlasPlayers.some((player) => !hasStoredServer(player.server));
    const clusterServers =
      atlasClusterKeys.length > 0
        ? await this.servers.find({ game: ATLAS_GAME, clusterKey: { $in: atlasClusterKeys } }).exec()
        : hasUnplacedAtlasPlayer
          ? await this.servers.find({ game: ATLAS_GAME }).exec()
          : [];
    const idsByCluster = clusterServerIdsByKey(clusterServers);
    const tribeMatches: Array<Record<string, unknown>> = [];

    for (const player of players) {
      if (player.tribeId == null) {
        continue;
      }

      const clusterIds = atlasClusterIdsForPlayer(player, serversById, idsByCluster, clusterServers);

      if (clusterIds) {
        tribeMatches.push({ game: ATLAS_GAME, tribeId: player.tribeId, ...atlasClusterScopeFilter(clusterIds) });
        continue;
      }

      if (isAtlasGame(player.game)) {
        tribeMatches.push({ game: ATLAS_GAME, tribeId: player.tribeId });
        continue;
      }

      tribeMatches.push({ server: player.server, tribeId: player.tribeId });
    }

    const tribes = tribeMatches.length > 0 ? await this.tribes.find({ $or: tribeMatches }, TRIBE_WITHOUT_LOGS).exec() : [];

    return players.map((player) => {
      const server = hasStoredServer(player.server) ? serversById.get(String(player.server)) : undefined;
      const tribe =
        player.tribeId == null ? undefined : tribeForPlayer(player, serversById, tribes, idsByCluster, clusterServers);

      return toPlayerLookup(player, server, tribe);
    });
  }
}

function atlasClusterIdsForPlayer(
  player: GameServerPlayerDocument,
  serversById: Map<string, GameServerDocument>,
  idsByCluster: Map<string, unknown[]>,
  clusterServers: GameServerDocument[]
): unknown[] | undefined {
  const clusterIds = atlasClusterServerIds(
    player.game,
    hasStoredServer(player.server) ? serversById.get(String(player.server)) : undefined,
    idsByCluster
  );

  if (clusterIds) {
    return clusterIds;
  }

  if (!isAtlasGame(player.game) || hasStoredServer(player.server) || clusterServers.length === 0) {
    return undefined;
  }

  const clusterKeys = [...idsByCluster.keys()];

  if (clusterKeys.length === 1) {
    return idsByCluster.get(clusterKeys[0]);
  }

  return clusterServers.map((server) => server._id);
}

function tribeForPlayer(
  player: GameServerPlayerDocument,
  serversById: Map<string, GameServerDocument>,
  tribes: GameServerTribeDocument[],
  idsByCluster: Map<string, unknown[]>,
  clusterServers: GameServerDocument[]
): GameServerTribeDocument | undefined {
  const clusterIds = atlasClusterIdsForPlayer(player, serversById, idsByCluster, clusterServers);

  if (clusterIds) {
    const clusterIdSet = new Set(clusterIds.map(String));

    return tribes.find(
      (tribe) =>
        tribe.tribeId === player.tribeId && (!hasStoredServer(tribe.server) || clusterIdSet.has(String(tribe.server)))
    );
  }

  if (isAtlasGame(player.game)) {
    return tribes.find((tribe) => tribe.game === ATLAS_GAME && tribe.tribeId === player.tribeId);
  }

  return tribes.find((tribe) => tribeKey(tribe.server, tribe.tribeId) === tribeKey(player.server, player.tribeId ?? 0));
}
