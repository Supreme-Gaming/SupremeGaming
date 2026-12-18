import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage } from 'mongoose';

import { containsPattern, LOOKUP_RESULT_LIMIT, tribeKey, TRIBE_WITHOUT_LOGS } from '../../search/game-data-search';
import { PlayersService } from '../players/players.service';
import { PlayerLookup } from '../players/player-lookup';
import { GameServer, GameServerDocument } from '../servers/schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerDocument } from '../servers/schemas/game-server-player.schema';
import { GameServerTribe, GameServerTribeDocument } from '../servers/schemas/game-server-tribe.schema';
import { TribeSearchQueryDto } from './dto/tribe-search-query.dto';

export interface TribeLookup extends Pick<GameServerTribe, 'game' | 'tribeId' | 'name' | 'ownerId' | 'fileUpdated'> {
  id: string;
  serverId: string;
  mapName?: string;
  port?: number;
  members: PlayerLookup[];
}

@Injectable()
export class TribesService {
  constructor(
    @InjectModel(GameServer.name) private readonly servers: Model<GameServerDocument>,
    @InjectModel(GameServerPlayer.name) private readonly players: Model<GameServerPlayerDocument>,
    @InjectModel(GameServerTribe.name) private readonly tribes: Model<GameServerTribeDocument>,
    private readonly playerLookups: PlayersService
  ) {}

  public async getById(id: string): Promise<TribeLookup> {
    const tribe = await this.tribes.findById(id, TRIBE_WITHOUT_LOGS).exec();

    if (!tribe) {
      throw new NotFoundException();
    }

    const [lookup] = await this.toLookups([tribe]);

    return lookup;
  }

  public async search(query: TribeSearchQueryDto): Promise<TribeLookup[]> {
    if (query.name === undefined && query.tribeId === undefined && !query.server?.mapName) {
      throw new BadRequestException('At least one tribe search field is required');
    }

    const mapName = query.server?.mapName;
    const tribes = mapName ? await this.searchByMap(query, mapName) : await this.searchLocal(query);

    if (tribes.length === 0) {
      return [];
    }

    return this.toLookups(tribes);
  }

  private async searchLocal(query: TribeSearchQueryDto): Promise<GameServerTribeDocument[]> {
    return this.tribes.find(this.localFilter(query), TRIBE_WITHOUT_LOGS).limit(LOOKUP_RESULT_LIMIT).exec();
  }

  private async searchByMap(query: TribeSearchQueryDto, mapName: string): Promise<GameServerTribeDocument[]> {
    const pipeline: PipelineStage[] = [
      { $match: this.localFilter(query) },
      { $project: { tribeLogs: 0 } },
      {
        $lookup: {
          from: this.servers.collection.collectionName,
          localField: 'server',
          foreignField: '_id',
          pipeline: [{ $project: { _id: 0, map_name: 1, port: 1 } }],
          as: 'serverInfo',
        },
      },
      { $match: { 'serverInfo.map_name': containsPattern(mapName) } },
      { $limit: LOOKUP_RESULT_LIMIT },
    ];

    return this.tribes.aggregate<GameServerTribeDocument>(pipeline).exec();
  }

  private localFilter(query: TribeSearchQueryDto): Record<string, unknown> {
    const filter: Record<string, unknown> = { game: query.game };

    if (query.name) {
      filter.name = containsPattern(query.name);
    }

    if (query.tribeId !== undefined) {
      filter.tribeId = query.tribeId;
    }

    return filter;
  }

  private async toLookups(tribes: GameServerTribeDocument[]): Promise<TribeLookup[]> {
    const members = await this.players
      .find({
        $or: tribes.map((tribe) => ({ game: tribe.game, server: tribe.server, tribeId: tribe.tribeId })),
      })
      .exec();
    const lookups = await this.playerLookups.lookupsFor(members);
    const membersByTribe = new Map<string, PlayerLookup[]>();

    for (const member of lookups) {
      if (member.tribeId === null) {
        continue;
      }

      const key = tribeKey(member.serverId, member.tribeId);
      const group = membersByTribe.get(key) ?? [];

      group.push(member);
      membersByTribe.set(key, group);
    }

    for (const group of membersByTribe.values()) {
      group.sort((left, right) => (right.fileUpdated ?? '').localeCompare(left.fileUpdated ?? ''));
    }

    const serverIds = [...new Set(tribes.map((tribe) => String(tribe.server)))];
    const servers = await this.servers.find({ _id: { $in: serverIds } }).exec();
    const serversById = new Map(servers.map((server) => [String(server._id), server]));

    return tribes.map((tribe) => {
      const server = serversById.get(String(tribe.server));

      return {
        id: String(tribe._id),
        serverId: String(tribe.server),
        game: tribe.game,
        mapName: server?.map_name,
        port: server?.port,
        tribeId: tribe.tribeId,
        name: tribe.name,
        ownerId: tribe.ownerId,
        fileUpdated: tribe.fileUpdated,
        members: membersByTribe.get(tribeKey(tribe.server, tribe.tribeId)) ?? [],
      };
    });
  }
}
