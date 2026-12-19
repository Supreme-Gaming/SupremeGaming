import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage } from 'mongoose';

import { containsPattern, searchPage } from '../../search/search';
import { PlayersService } from '../players/players.service';
import { PlayerLookup } from '../players/player-lookup';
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
import { TribeSearchQueryDto } from './dto/tribe-search-query.dto';
import { tribeTermClauses } from './tribe-search';

const PAGE_SORT = { fileUpdated: -1, _id: -1 } as const;

export interface TribeLookup extends Pick<GameServerTribe, 'game' | 'tribeId' | 'name' | 'ownerId' | 'fileUpdated'> {
  id: string;
  serverId?: string;
  mapName?: string;
  port?: number;
  memberCount?: number;
  members: PlayerLookup[];
}

interface ClusterScope {
  serversById: Map<string, GameServerDocument>;
  idsByCluster: Map<string, unknown[]>;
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
    const scope = await this.clusterScope(tribes);
    const counts = isAtlasGame(tribes[0].game)
      ? await this.atlasMemberCounts(tribes, scope)
      : await this.arkMemberCounts(tribes);
    const serversById = scope.serversById;

    return tribes.map((tribe) => {
      const server = hasStoredServer(tribe.server) ? serversById.get(String(tribe.server)) : undefined;

      return {
        ...this.tribeFields(tribe, server),
        memberCount: this.atlasOrArkMemberCount(tribe, scope, counts),
        members: [],
      };
    });
  }

  private async toLookups(tribes: GameServerTribeDocument[]): Promise<TribeLookup[]> {
    const scope = await this.clusterScope(tribes);
    const members = await this.players
      .find({
        $or: tribes.map((tribe) => this.memberMatch(tribe, scope)),
      })
      .exec();
    const lookups = await this.playerLookups.lookupsFor(members);
    const serversById = scope.serversById;

    return tribes.map((tribe) => {
      const server = hasStoredServer(tribe.server) ? serversById.get(String(tribe.server)) : undefined;
      const tribeMembers = lookups
        .filter((member) => this.memberBelongsToTribe(member, tribe, scope))
        .sort((left, right) => (right.fileUpdated ?? '').localeCompare(left.fileUpdated ?? ''));

      return {
        ...this.tribeFields(tribe, server),
        members: tribeMembers,
      };
    });
  }

  private async arkMemberCounts(tribes: GameServerTribeDocument[]): Promise<Map<string, number>> {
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

    return new Map(counts.map((row) => [tribeKey(row._id.server, row._id.tribeId), row.count]));
  }

  private async atlasMemberCounts(tribes: GameServerTribeDocument[], scope: ClusterScope): Promise<Map<string, number>> {
    const counts = await this.players
      .aggregate<AtlasMemberCountRow>([
        {
          $match: {
            $or: tribes.map((tribe) => this.memberMatch(tribe, scope)),
          },
        },
        {
          $lookup: {
            from: this.servers.collection.collectionName,
            localField: 'server',
            foreignField: '_id',
            pipeline: [{ $project: { clusterKey: 1 } }],
            as: 'serverInfo',
          },
        },
        {
          $group: {
            _id: {
              tribeId: '$tribeId',
              clusterKey: { $arrayElemAt: ['$serverInfo.clusterKey', 0] },
            },
            count: { $sum: 1 },
          },
        },
      ])
      .exec();

    return new Map(counts.map((row) => [`${row._id.clusterKey ?? ''}:${row._id.tribeId}`, row.count]));
  }

  private async clusterScope(tribes: GameServerTribeDocument[]): Promise<ClusterScope> {
    const serversById = await this.serversById(tribes);
    const atlasTribes = tribes.filter((tribe) => isAtlasGame(tribe.game));
    const atlasClusterKeys = [
      ...new Set(
        atlasTribes
          .map((tribe) => (hasStoredServer(tribe.server) ? serversById.get(String(tribe.server))?.clusterKey : undefined))
          .filter((clusterKey): clusterKey is string => Boolean(clusterKey))
      ),
    ];
    const hasUnplacedAtlasTribe = atlasTribes.some((tribe) => !hasStoredServer(tribe.server));
    const clusterServers =
      atlasClusterKeys.length > 0
        ? await this.servers.find({ game: ATLAS_GAME, clusterKey: { $in: atlasClusterKeys } }).exec()
        : hasUnplacedAtlasTribe
          ? await this.servers.find({ game: ATLAS_GAME }).exec()
          : [];

    for (const server of clusterServers) {
      serversById.set(String(server._id), server);
    }

    return {
      serversById,
      idsByCluster: clusterServerIdsByKey(clusterServers),
    };
  }

  private memberMatch(tribe: GameServerTribeDocument, scope: ClusterScope): Record<string, unknown> {
    const clusterIds = atlasClusterIdsForTribe(tribe, scope);

    if (clusterIds) {
      return { game: ATLAS_GAME, tribeId: tribe.tribeId, ...atlasClusterScopeFilter(clusterIds) };
    }

    if (isAtlasGame(tribe.game)) {
      return { game: ATLAS_GAME, tribeId: tribe.tribeId };
    }

    return { game: tribe.game, server: tribe.server, tribeId: tribe.tribeId };
  }

  private memberBelongsToTribe(member: PlayerLookup, tribe: GameServerTribeDocument, scope: ClusterScope): boolean {
    if (member.tribeId !== tribe.tribeId) {
      return false;
    }

    const clusterIds = atlasClusterIdsForTribe(tribe, scope);

    if (clusterIds) {
      return !member.serverId || clusterIds.map(String).includes(member.serverId);
    }

    if (isAtlasGame(tribe.game)) {
      return member.game === ATLAS_GAME;
    }

    return member.serverId === String(tribe.server);
  }

  private atlasOrArkMemberCount(
    tribe: GameServerTribeDocument,
    scope: ClusterScope,
    counts: Map<string, number>
  ): number {
    const placed = counts.get(this.memberCountKey(tribe, scope)) ?? 0;

    if (!isAtlasGame(tribe.game) || this.memberCountKey(tribe, scope).startsWith(':')) {
      return placed;
    }

    return placed + (counts.get(`:${tribe.tribeId}`) ?? 0);
  }

  private memberCountKey(tribe: GameServerTribeDocument, scope: ClusterScope): string {
    const clusterKey = hasStoredServer(tribe.server) ? scope.serversById.get(String(tribe.server))?.clusterKey : undefined;

    if (isAtlasGame(tribe.game) && clusterKey) {
      return `${clusterKey}:${tribe.tribeId}`;
    }

    if (isAtlasGame(tribe.game)) {
      return `:${tribe.tribeId}`;
    }

    return tribeKey(tribe.server, tribe.tribeId);
  }

  private async serversById(tribes: GameServerTribeDocument[]): Promise<Map<string, GameServerDocument>> {
    const serverIds = [
      ...new Set(tribes.filter((tribe) => hasStoredServer(tribe.server)).map((tribe) => String(tribe.server))),
    ];
    const servers = serverIds.length > 0 ? await this.servers.find({ _id: { $in: serverIds } }).exec() : [];

    return new Map(servers.map((server) => [String(server._id), server]));
  }

  private tribeFields(
    tribe: GameServerTribeDocument,
    server: GameServerDocument | undefined
  ): Omit<TribeLookup, 'members' | 'memberCount'> {
    return {
      id: String(tribe._id),
      serverId: hasStoredServer(tribe.server) ? String(tribe.server) : undefined,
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

function atlasClusterIdsForTribe(tribe: GameServerTribeDocument, scope: ClusterScope): unknown[] | undefined {
  const clusterIds = atlasClusterServerIds(
    tribe.game,
    hasStoredServer(tribe.server) ? scope.serversById.get(String(tribe.server)) : undefined,
    scope.idsByCluster
  );

  if (clusterIds) {
    return clusterIds;
  }

  if (!isAtlasGame(tribe.game) || hasStoredServer(tribe.server) || scope.idsByCluster.size === 0) {
    return undefined;
  }

  const clusterKeys = [...scope.idsByCluster.keys()];

  if (clusterKeys.length === 1) {
    return scope.idsByCluster.get(clusterKeys[0]);
  }

  return [...scope.serversById.keys()];
}

interface MemberCountRow {
  _id: { server: unknown; tribeId: number };
  count: number;
}

interface AtlasMemberCountRow {
  _id: { tribeId: number; clusterKey?: string };
  count: number;
}
