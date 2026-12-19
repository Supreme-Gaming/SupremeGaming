import { PipelineStage } from 'mongoose';

import { containsPattern, SEARCH_TERM_LIMIT, searchPage } from '../../search/search';
import { ATLAS_GAME } from '../servers/atlas-cluster';
import { PlayerSearchQueryDto } from './dto/player-search-query.dto';

export interface PlayerSearchCollections {
  tribes: string;
  servers: string;
}

const PAGE_SORT = { fileUpdated: -1, _id: -1 } as const;

export function playerTermClauses(term: string): Array<Record<string, unknown>> {
  const trimmed = term.trim().slice(0, SEARCH_TERM_LIMIT);

  if (!trimmed) {
    return [];
  }

  const clauses: Array<Record<string, unknown>> = [
    { characterName: containsPattern(trimmed) },
    { playerName: containsPattern(trimmed) },
  ];

  if (/^\d{17}$/.test(trimmed)) {
    clauses.push({ steamId: containsPattern(trimmed) });
  }

  if (/^[0-9a-fA-F]{32}$/.test(trimmed)) {
    clauses.push({ eosId: containsPattern(trimmed) });
  }

  if (/^\d+$/.test(trimmed)) {
    const playerId = Number(trimmed);

    if (Number.isSafeInteger(playerId)) {
      clauses.push({ playerId });
    }
  }

  return clauses;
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

  const termClauses = query.q ? playerTermClauses(query.q) : [];

  if (termClauses.length > 0) {
    match.$or = termClauses;
  }

  const stages: PipelineStage[] = [{ $match: match }];
  const tribeFilter = query.tribe?.name ? containsPattern(query.tribe.name) : undefined;
  const mapFilter = query.server?.mapName ? containsPattern(query.server.mapName) : undefined;

  if (tribeFilter) {
    stages.push(tribeLookup(collections.tribes, collections.servers), { $match: { 'tribe.name': tribeFilter } });
  }

  if (mapFilter) {
    stages.push(serverLookup(collections.servers), { $match: { 'serverInfo.mapName': mapFilter } });
  }

  const page = searchPage(query);

  stages.push({ $sort: PAGE_SORT }, { $skip: page.offset }, { $limit: page.limit });

  if (!tribeFilter) {
    stages.push(tribeLookup(collections.tribes, collections.servers));
  }

  if (!mapFilter) {
    stages.push(serverLookup(collections.servers));
  }

  return stages;
}

function tribeLookup(from: string, serversFrom: string): PipelineStage {
  return {
    $lookup: {
      from,
      let: { playerServer: '$server', tribeId: '$tribeId', game: '$game' },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ['$tribeId', '$$tribeId'] },
          },
        },
        {
          $lookup: {
            from: serversFrom,
            let: { playerServerId: '$$playerServer' },
            pipeline: [
              { $match: { $expr: { $eq: ['$_id', '$$playerServerId'] } } },
              { $project: { clusterKey: 1 } },
              { $limit: 1 },
            ],
            as: 'playerServerInfo',
          },
        },
        {
          $lookup: {
            from: serversFrom,
            let: {
              clusterKey: { $arrayElemAt: ['$playerServerInfo.clusterKey', 0] },
              game: '$$game',
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$$game', ATLAS_GAME] },
                      { $eq: ['$game', ATLAS_GAME] },
                      { $eq: ['$clusterKey', '$$clusterKey'] },
                      { $ne: ['$$clusterKey', null] },
                      { $ne: ['$$clusterKey', ''] },
                    ],
                  },
                },
              },
              { $project: { _id: 1 } },
            ],
            as: 'clusterServers',
          },
        },
        {
          $match: {
            $expr: {
              $cond: [
                { $eq: ['$$game', ATLAS_GAME] },
                {
                  $or: [
                    { $eq: ['$server', null] },
                    {
                      $and: [
                        { $gt: [{ $size: '$clusterServers' }, 0] },
                        { $in: ['$server', '$clusterServers._id'] },
                      ],
                    },
                    {
                      $and: [{ $eq: [{ $size: '$clusterServers' }, 0] }, { $eq: ['$game', ATLAS_GAME] }],
                    },
                  ],
                },
                { $eq: ['$server', '$$playerServer'] },
              ],
            },
          },
        },
        { $project: { _id: 1, name: 1 } },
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
      pipeline: [{ $project: { _id: 0, mapName: 1, port: 1 } }],
      as: 'serverInfo',
    },
  };
}
