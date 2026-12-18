import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { tribeKey, TRIBE_WITHOUT_LOGS } from '../../search/game-data-search';
import { GameServer, GameServerDocument } from '../servers/schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerDocument } from '../servers/schemas/game-server-player.schema';
import { GameServerTribe, GameServerTribeDocument } from '../servers/schemas/game-server-tribe.schema';
import { PlayerSearchQueryDto } from './dto/player-search-query.dto';
import { PlayerLookup, PlayerLookupDocument, toPlayerLookup } from './player-lookup';
import { buildPlayerSearchPipeline, playerSearchHasFilter } from './player-search';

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
    if (!playerSearchHasFilter(query)) {
      throw new BadRequestException('At least one player search field is required');
    }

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

    const serverIds = [...new Set(players.map((player) => String(player.server)))];
    const tribeMatches = players.flatMap((player) =>
      player.tribeId != null ? [{ server: player.server, tribeId: player.tribeId }] : []
    );

    const [servers, tribes] = await Promise.all([
      this.servers.find({ _id: { $in: serverIds } }).exec(),
      tribeMatches.length > 0 ? this.tribes.find({ $or: tribeMatches }, TRIBE_WITHOUT_LOGS).exec() : Promise.resolve([]),
    ]);

    const serversById = new Map(servers.map((server) => [String(server._id), server]));
    const tribesByKey = new Map(tribes.map((tribe) => [tribeKey(tribe.server, tribe.tribeId), tribe]));

    return players.map((player) => {
      const tribe = player.tribeId == null ? undefined : tribesByKey.get(tribeKey(player.server, player.tribeId));

      return toPlayerLookup(player, serversById.get(String(player.server)), tribe);
    });
  }
}
