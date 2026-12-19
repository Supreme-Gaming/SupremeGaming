import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage } from 'mongoose';

import { containsPattern, searchPage } from '../../search/search';
import { PlayersService } from '../players/players.service';
import { PlayerLookup } from '../players/player-lookup';
import { GameServer, GameServerDocument } from '../servers/schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerDocument } from '../servers/schemas/game-server-player.schema';
import {
  GameServerTribe,
  GameServerTribeDocument,
  TRIBE_WITHOUT_LOGS,
  tribeKey,
} from '../servers/schemas/game-server-tribe.schema';
import { TribeSearchQueryDto } from './dto/tribe-search-query.dto';
import { tribeTermClauses } from './tribe-search';

const PAGE_SORT = { fileUpdated: -1, _id: -1 } as const;

export interface TribeLookup extends Pick<GameServerTribe, 'game' | 'tribeId' | 'name' | 'ownerId' | 'fileUpdated'> {
  id: string;
  serverId: string;
  mapName?: string;
  port?: number;
  memberCount?: number;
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
    const mapName = query.server?.mapName;
    const tribes = mapName ? await this.searchByMap(query, mapName) : await this.searchLocal(query);

    if (tribes.length === 0) {
      return [];
    }

    return this.toPageLookups(tribes);
  }

  private async searchLocal(query: TribeSearchQueryDto): Promise<GameServerTribeDocument[]> {
    const page = searchPage(query);

    return this.tribes
      .find(this.localFilter(query), TRIBE_WITHOUT_LOGS)
      .sort(PAGE_SORT)
      .skip(page.offset)
      .limit(page.limit)
      .exec();
  }

  private async searchByMap(query: TribeSearchQueryDto, mapName: string): Promise<GameServerTribeDocument[]> {
    const page = searchPage(query);
    const pipeline: PipelineStage[] = [
      { $match: this.localFilter(query) },
      { $project: TRIBE_WITHOUT_LOGS },
      {
        $lookup: {
          from: this.servers.collection.collectionName,
          localField: 'server',
          foreignField: '_id',
          pipeline: [{ $project: { _id: 0, mapName: 1, port: 1 } }],
          as: 'serverInfo',
        },
      },
      { $match: { 'serverInfo.mapName': containsPattern(mapName) } },
      { $sort: PAGE_SORT },
      { $skip: page.offset },
      { $limit: page.limit },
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

    const termClauses = query.q ? tribeTermClauses(query.q) : [];

    if (termClauses.length > 0) {
      filter.$or = termClauses;
    }

    return filter;
  }

  private async toPageLookups(tribes: GameServerTribeDocument[]): Promise<TribeLookup[]> {
    const counts = await this.players
      .aggregate<MemberCountRow>([
        {
          $match: {
            $or: tribes.map((tribe) => ({ game: tribe.game, server: tribe.server, tribeId: tribe.tribeId })),
          },
        },
        {
          $group: {
            _id: { server: '$server', tribeId: '$tribeId' },
            count: { $sum: 1 },
          },
        },
      ])
      .exec();
    const countByTribe = new Map(counts.map((row) => [tribeKey(row._id.server, row._id.tribeId), row.count]));
    const serversById = await this.serversById(tribes);

    return tribes.map((tribe) => {
      const server = serversById.get(String(tribe.server));

      return {
        ...this.tribeFields(tribe, server),
        memberCount: countByTribe.get(tribeKey(tribe.server, tribe.tribeId)) ?? 0,
        members: [],
      };
    });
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

    const serversById = await this.serversById(tribes);

    return tribes.map((tribe) => {
      const server = serversById.get(String(tribe.server));

      return {
        ...this.tribeFields(tribe, server),
        members: membersByTribe.get(tribeKey(tribe.server, tribe.tribeId)) ?? [],
      };
    });
  }

  private async serversById(tribes: GameServerTribeDocument[]): Promise<Map<string, GameServerDocument>> {
    const serverIds = [...new Set(tribes.map((tribe) => String(tribe.server)))];
    const servers = await this.servers.find({ _id: { $in: serverIds } }).exec();

    return new Map(servers.map((server) => [String(server._id), server]));
  }

  private tribeFields(
    tribe: GameServerTribeDocument,
    server: GameServerDocument | undefined
  ): Omit<TribeLookup, 'members' | 'memberCount'> {
    return {
      id: String(tribe._id),
      serverId: String(tribe.server),
      game: tribe.game,
      mapName: server?.mapName,
      port: server?.port,
      tribeId: tribe.tribeId,
      name: tribe.name,
      ownerId: tribe.ownerId,
      fileUpdated: tribe.fileUpdated,
    };
  }
}

interface MemberCountRow {
  _id: { server: unknown; tribeId: number };
  count: number;
}
