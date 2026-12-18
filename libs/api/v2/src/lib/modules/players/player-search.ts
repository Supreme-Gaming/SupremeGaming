import { PipelineStage } from 'mongoose';

import { containsPattern, LOOKUP_RESULT_LIMIT } from '../../search/game-data-search';
import { PlayerSearchQueryDto } from './dto/player-search-query.dto';

export interface PlayerSearchCollections {
  tribes: string;
  servers: string;
}

export function playerSearchHasFilter(query: PlayerSearchQueryDto): boolean {
  return Boolean(
    query.characterName ||
      query.playerName ||
      query.steamId ||
      query.eosId ||
      query.playerId !== undefined ||
      query.tribe?.name ||
      query.server?.mapName
  );
}

export function buildPlayerSearchPipeline(
  collections: PlayerSearchCollections,
  query: PlayerSearchQueryDto
): PipelineStage[] {
  const match: Record<string, unknown> = {};

  if (query.game) {
    match.game = query.game;
  }

  if (query.characterName) {
    match.characterName = containsPattern(query.characterName);
  }

  if (query.playerName) {
    match.playerName = containsPattern(query.playerName);
  }

  if (query.steamId) {
    match.steamId = containsPattern(query.steamId);
  }

  if (query.eosId) {
    match.eosId = containsPattern(query.eosId);
  }

  if (query.playerId !== undefined) {
    match.playerId = query.playerId;
  }

  const stages: PipelineStage[] = [{ $match: match }];
  const tribeFilter = query.tribe?.name ? containsPattern(query.tribe.name) : undefined;
  const mapFilter = query.server?.mapName ? containsPattern(query.server.mapName) : undefined;

  if (tribeFilter) {
    stages.push(tribeLookup(collections.tribes), { $match: { 'tribe.name': tribeFilter } });
  }

  if (mapFilter) {
    stages.push(serverLookup(collections.servers), { $match: { 'serverInfo.map_name': mapFilter } });
  }

  stages.push({ $sort: { fileUpdated: -1 } }, { $limit: LOOKUP_RESULT_LIMIT });

  if (!tribeFilter) {
    stages.push(tribeLookup(collections.tribes));
  }

  if (!mapFilter) {
    stages.push(serverLookup(collections.servers));
  }

  return stages;
}

function tribeLookup(from: string): PipelineStage {
  return {
    $lookup: {
      from,
      let: { server: '$server', tribeId: '$tribeId' },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [{ $eq: ['$server', '$$server'] }, { $eq: ['$tribeId', '$$tribeId'] }],
            },
          },
        },
        { $project: { _id: 0, name: 1 } },
        { $limit: 1 },
      ],
      as: 'tribe',
    },
  };
}

function serverLookup(from: string): PipelineStage {
  return {
    $lookup: {
      from,
      localField: 'server',
      foreignField: '_id',
      pipeline: [{ $project: { _id: 0, map_name: 1, port: 1 } }],
      as: 'serverInfo',
    },
  };
}
