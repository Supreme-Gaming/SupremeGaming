import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { atlasRowClusterKey, ATLAS_GAME, hasStoredServer, isAtlasGame } from '../servers/atlas-cluster';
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
    const tribeMatches: Array<Record<string, unknown>> = [];

    for (const player of players) {
      if (player.tribeId == null) {
        continue;
      }

      if (isAtlasGame(player.game)) {
        const clusterKey = atlasRowClusterKey(player, serversById);

        if (clusterKey) {
          tribeMatches.push({ game: ATLAS_GAME, clusterKey, tribeId: player.tribeId });
        }

        continue;
      }

      tribeMatches.push({ server: player.server, tribeId: player.tribeId });
    }

    const tribes = tribeMatches.length > 0 ? await this.tribes.find({ $or: tribeMatches }, TRIBE_WITHOUT_LOGS).exec() : [];

    return players.map((player) => {
      const server = hasStoredServer(player.server) ? serversById.get(String(player.server)) : undefined;
      const tribe = player.tribeId == null ? undefined : tribeForPlayer(player, serversById, tribes);

      return toPlayerLookup(player, server, tribe);
    });
  }
}

function tribeForPlayer(
  player: GameServerPlayerDocument,
  serversById: Map<string, GameServerDocument>,
  tribes: GameServerTribeDocument[]
): GameServerTribeDocument | undefined {
  if (isAtlasGame(player.game)) {
    const clusterKey = atlasRowClusterKey(player, serversById);

    if (!clusterKey) {
      return undefined;
    }

    return tribes.find(
      (tribe) => tribe.tribeId === player.tribeId && atlasRowClusterKey(tribe, serversById) === clusterKey
    );
  }

  return tribes.find((tribe) => tribeKey(tribe.server, tribe.tribeId) === tribeKey(player.server, player.tribeId ?? 0));
}
