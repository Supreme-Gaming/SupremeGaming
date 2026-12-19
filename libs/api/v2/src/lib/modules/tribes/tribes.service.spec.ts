import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { toDto } from '../../dto/to-dto';
import { SEARCH_PAGE_DEFAULT_LIMIT } from '../../search/search';
import { PlayersService } from '../players/players.service';
import { GameServer } from '../servers/schemas/game-server.schema';
import { GameServerPlayer } from '../servers/schemas/game-server-player.schema';
import { GameServerTribe } from '../servers/schemas/game-server-tribe.schema';
import { TribeLookupResponseDto } from './dto/tribe-lookup-response.dto';
import { TribesService } from './tribes.service';

const serverId = '507f1f77bcf86cd799439011';
const playerDocId = '507f1f77bcf86cd799439012';
const otherPlayerDocId = '507f1f77bcf86cd799439014';
const tribeDocId = '507f1f77bcf86cd799439013';
const collectedAt = '2026-08-23T07:00:00.000Z';

function queryChain<T>(value: T) {
  const exec = jest.fn().mockResolvedValue(value);
  const limit = jest.fn().mockReturnValue({ exec });
  const skip = jest.fn().mockReturnValue({ limit });
  const sort = jest.fn().mockReturnValue({ skip });

  return { sort, skip, limit, exec };
}

function serverRecord() {
  return {
    _id: serverId,
    port: 7777,
    mapName: 'TheIsland',
    game: 'ark-ascended',
  };
}

function tribeRecord() {
  return {
    _id: tribeDocId,
    server: serverId,
    game: 'ark-ascended',
    tribeId: 9,
    name: 'Alpha',
    ownerId: 1001,
    fileUpdated: collectedAt,
    tribeLogs: ['secret log'],
    tribeMemberNames: ['Ada', 'Bea'],
  };
}

function playerRecord(overrides: Record<string, unknown> = {}) {
  return {
    _id: playerDocId,
    server: serverId,
    game: 'ark-ascended',
    playerId: 1001,
    characterName: 'Ada',
    playerName: 'AdaSteam',
    level: 80,
    steamId: '76561198000000000',
    eosId: 'eos-1',
    tribeId: 9,
    fileUpdated: collectedAt,
    ...overrides,
  };
}

describe('TribesService', () => {
  const tribeChains: Array<ReturnType<typeof queryChain>> = [];

  const tribeModel = {
    find: jest.fn(),
    findById: jest.fn(),
    aggregate: jest.fn(),
    collection: { collectionName: 'tribes' },
  };
  const playerModel = { find: jest.fn(), aggregate: jest.fn() };
  const serverModel = {
    find: jest.fn(),
    collection: { collectionName: 'game_servers' },
  };

  let service: TribesService;

  beforeEach(async () => {
    tribeChains.length = 0;
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TribesService,
        PlayersService,
        { provide: getModelToken(GameServer.name), useValue: serverModel },
        { provide: getModelToken(GameServerPlayer.name), useValue: playerModel },
        { provide: getModelToken(GameServerTribe.name), useValue: tribeModel },
      ],
    }).compile();

    service = module.get(TribesService);
  });

  function mockMemberCounts(count: number) {
    playerModel.aggregate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(count > 0 ? [{ _id: { server: serverId, tribeId: 9 }, count }] : []),
    });
  }

  function mockSearch(players: unknown[]) {
    tribeModel.find.mockImplementation(() => {
      const chain = queryChain([tribeRecord()]);

      tribeChains.push(chain);

      return chain;
    });
    playerModel.find.mockImplementation(() => queryChain(players));
    mockMemberCounts(players.length);
    serverModel.find.mockImplementation(() => queryChain([serverRecord()]));
  }

  it('counts members for a tribe name match and leaves tribe logs out', async () => {
    mockSearch([
      playerRecord({ fileUpdated: '2026-01-01T00:00:00.000Z' }),
      playerRecord({
        _id: otherPlayerDocId,
        playerId: 1002,
        characterName: 'Bea',
        fileUpdated: collectedAt,
      }),
    ]);

    const result = await service.search({ game: 'ark-ascended', name: 'Alpha' });

    expect(tribeModel.find).toHaveBeenCalledWith(
      expect.objectContaining({
        game: 'ark-ascended',
        name: expect.any(RegExp),
      }),
      { tribeLogs: 0 }
    );
    expect(tribeModel.aggregate).not.toHaveBeenCalled();
    expect(playerModel.find).not.toHaveBeenCalled();
    expect(playerModel.aggregate).toHaveBeenCalledWith([
      { $match: { $or: [{ game: 'ark-ascended', server: serverId, tribeId: 9 }] } },
      { $group: { _id: { server: '$server', tribeId: '$tribeId' }, count: { $sum: 1 } } },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: tribeDocId,
      serverId,
      game: 'ark-ascended',
      mapName: 'TheIsland',
      port: 7777,
      tribeId: 9,
      name: 'Alpha',
      ownerId: 1001,
      fileUpdated: collectedAt,
    });
    expect(result[0].memberCount).toBe(2);
    expect(result[0].members).toEqual([]);
    expect(JSON.stringify(result)).not.toContain('secret log');
    expect(JSON.stringify(result)).not.toContain('tribeLogs');

    await expect(toDto(TribeLookupResponseDto, result)).resolves.toHaveLength(1);

    for (const call of tribeModel.find.mock.calls) {
      expect(call[1]).toEqual({ tribeLogs: 0 });
    }
  });

  it('matches a numeric query to tribeId exactly', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', tribeId: 9 });

    expect(tribeModel.find).toHaveBeenCalledWith({ game: 'ark-ascended', tribeId: 9 }, { tribeLogs: 0 });
    expect(tribeModel.aggregate).not.toHaveBeenCalled();
  });

  it('escapes regex metacharacters in the tribe name', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', name: 'Al.ha' });

    const filter = tribeModel.find.mock.calls[0][0] as { name: RegExp };
    const pattern = filter.name;

    expect(pattern.test('Al.ha')).toBe(true);
    expect(pattern.test('Alpha')).toBe(false);
    expect(pattern.flags).toContain('i');
  });

  it('caps the tribe query and skips member lookup when nothing matches', async () => {
    tribeModel.find.mockImplementation(() => {
      const chain = queryChain([]);

      tribeChains.push(chain);

      return chain;
    });

    const result = await service.search({ game: 'ark-ascended', name: 'Missing' });

    expect(result).toEqual([]);
    expect(tribeChains[0].sort).toHaveBeenCalledWith({ fileUpdated: -1, _id: -1 });
    expect(tribeChains[0].skip).toHaveBeenCalledWith(0);
    expect(tribeChains[0].limit).toHaveBeenCalledWith(SEARCH_PAGE_DEFAULT_LIMIT);
    expect(playerModel.find).not.toHaveBeenCalled();
    expect(playerModel.aggregate).not.toHaveBeenCalled();
  });

  it('inner-joins the server when server.mapName is set', async () => {
    tribeModel.aggregate.mockReturnValue({ exec: jest.fn().mockResolvedValue([tribeRecord()]) });
    tribeModel.find.mockImplementation(() => queryChain([{ server: serverId, tribeId: 9, name: 'Alpha' }]));
    playerModel.find.mockImplementation(() => queryChain([playerRecord()]));
    mockMemberCounts(1);
    serverModel.find.mockImplementation(() => queryChain([serverRecord()]));

    const result = await service.search({ game: 'ark-ascended', server: { mapName: 'TheIsland' } });
    const stages = tribeModel.aggregate.mock.calls[0][0] as Array<{
      $match?: Record<string, unknown>;
      $lookup?: { from?: string };
      $sort?: Record<string, number>;
      $skip?: number;
      $limit?: number;
    }>;
    const limitAt = stages.findIndex((stage) => stage.$limit !== undefined);
    const skipAt = stages.findIndex((stage) => stage.$skip !== undefined);
    const sortAt = stages.findIndex((stage) => stage.$sort !== undefined);
    const serverAt = stages.findIndex((stage) => stage.$lookup?.from === 'game_servers');
    const pattern = stages.find((stage) => stage.$match?.['serverInfo.mapName'])?.$match?.['serverInfo.mapName'] as RegExp;

    expect(tribeModel.find.mock.calls.some((call) => 'game' in call[0])).toBe(false);
    expect(serverAt).toBeLessThan(sortAt);
    expect(sortAt).toBeLessThan(skipAt);
    expect(skipAt).toBeLessThan(limitAt);
    expect(stages[limitAt].$limit).toBe(SEARCH_PAGE_DEFAULT_LIMIT);
    expect(pattern.test('TheIsland')).toBe(true);
    expect(result[0].name).toBe('Alpha');
    expect(result[0].mapName).toBe('TheIsland');
  });

  it('lists a game page when no search field is set', async () => {
    mockSearch([]);

    const result = await service.search({ game: 'ark-ascended' });

    expect(tribeModel.find).toHaveBeenCalledWith({ game: 'ark-ascended' }, { tribeLogs: 0 });
    expect(tribeModel.aggregate).not.toHaveBeenCalled();
    expect(tribeChains[0].sort).toHaveBeenCalledWith({ fileUpdated: -1, _id: -1 });
    expect(tribeChains[0].skip).toHaveBeenCalledWith(0);
    expect(tribeChains[0].limit).toHaveBeenCalledWith(SEARCH_PAGE_DEFAULT_LIMIT);
    expect(result[0].members).toEqual([]);
    expect(result[0].memberCount).toBe(0);
  });

  it('ors a typed name with tribe id and does not and them', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', q: '9', offset: 25, limit: 10 });

    const filter = tribeModel.find.mock.calls[0][0] as {
      name?: RegExp;
      tribeId?: number;
      $or: Array<Record<string, unknown>>;
    };

    expect(filter.name).toBeUndefined();
    expect(filter.tribeId).toBeUndefined();
    expect(filter.$or).toHaveLength(2);
    expect((filter.$or[0].name as RegExp).test('9')).toBe(true);
    expect(filter.$or[1]).toEqual({ tribeId: 9 });
    expect(tribeChains[0].skip).toHaveBeenCalledWith(25);
    expect(tribeChains[0].limit).toHaveBeenCalledWith(10);
  });

  it('ors only the tribe name when the term is not an id', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-evolved', q: ' Alpha ' });

    const filter = tribeModel.find.mock.calls[0][0] as { $or: Array<Record<string, unknown>> };

    expect(filter.$or).toHaveLength(1);
    expect((filter.$or[0].name as RegExp).test('alpha')).toBe(true);
  });

  it('loads one tribe by document id', async () => {
    mockSearch([playerRecord()]);
    tribeModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(tribeRecord()) });

    const result = await service.getById(tribeDocId);

    expect(tribeModel.findById).toHaveBeenCalledWith(tribeDocId, { tribeLogs: 0 });
    expect(tribeModel.aggregate).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      id: tribeDocId,
      name: 'Alpha',
      tribeId: 9,
      mapName: 'TheIsland',
    });
    expect(result.members.map((member) => member.characterName)).toEqual(['Ada']);
    expect(playerModel.aggregate).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain('secret log');
  });

  it('throws when the tribe does not exist', async () => {
    tribeModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await expect(service.getById(tribeDocId)).rejects.toBeInstanceOf(NotFoundException);
    expect(playerModel.find).not.toHaveBeenCalled();
  });

  it('includes Atlas members on other grids in the same cluster', async () => {
    const gridB3 = '507f1f77bcf86cd799439021';
    const gridF6 = '507f1f77bcf86cd799439022';
    const atlasTribe = {
      _id: tribeDocId,
      server: gridF6,
      game: 'atlas',
      tribeId: 9,
      name: 'Company',
      ownerId: 1001,
      fileUpdated: collectedAt,
    };
    const b3Server = { _id: gridB3, port: 27000, mapName: 'B3', game: 'atlas', clusterKey: 'pve' };
    const f6Server = { _id: gridF6, port: 27001, mapName: 'F6', game: 'atlas', clusterKey: 'pve' };
    const memberOnB3 = playerRecord({
      server: gridB3,
      game: 'atlas',
      characterName: 'Ada',
    });

    tribeModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(atlasTribe) });
    serverModel.find.mockImplementation(() => queryChain([b3Server, f6Server]));
    playerModel.find.mockImplementation(() => queryChain([memberOnB3]));
    tribeModel.find.mockImplementation(() => queryChain([{ ...atlasTribe, name: 'Company' }]));

    const result = await service.getById(tribeDocId);

    expect(playerModel.find).toHaveBeenCalledWith({
      $or: [
        {
          game: 'atlas',
          tribeId: 9,
          $or: [{ server: { $in: [gridB3, gridF6] } }, { server: null }, { server: { $exists: false } }],
        },
      ],
    });
    expect(result.members.map((member) => member.characterName)).toEqual(['Ada']);
    expect(result.members[0].serverId).toBe(gridB3);
    expect(result.mapName).toBe('F6');
    expect(result.port).toBe(27001);
  });
});
