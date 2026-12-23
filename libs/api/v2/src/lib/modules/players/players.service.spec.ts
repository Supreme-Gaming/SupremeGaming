import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { toDto } from '../../dto/to-dto';
import { SEARCH_PAGE_DEFAULT_LIMIT } from '../../search/search';
import { GameServer } from '../servers/schemas/game-server.schema';
import { GameServerPlayer } from '../servers/schemas/game-server-player.schema';
import { GameServerTribe } from '../servers/schemas/game-server-tribe.schema';
import { PlayerLookupResponseDto } from './dto/player-lookup-response.dto';
import { PlayersService } from './players.service';

const serverId = '507f1f77bcf86cd799439011';
const playerDocId = '507f1f77bcf86cd799439012';
const tribeDocId = '507f1f77bcf86cd799439013';
const collectedAt = '2026-08-23T07:00:00.000Z';

function serverRecord() {
  return {
    _id: serverId,
    port: 7777,
    mapName: 'TheIsland',
    game: 'ark-ascended',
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

type Stage = {
  $match?: Record<string, unknown>;
  $lookup?: { from?: string; as?: string; localField?: string; foreignField?: string; pipeline?: Stage[] };
  $sort?: Record<string, number>;
  $skip?: number;
  $limit?: number;
};

describe('PlayersService', () => {
  const tribeModel = {
    find: jest.fn(),
    collection: { collectionName: 'tribes' },
  };
  const playerModel = { find: jest.fn(), findById: jest.fn(), aggregate: jest.fn() };
  const serverModel = {
    find: jest.fn(),
    collection: { collectionName: 'game_servers' },
  };

  let service: PlayersService;

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlayersService,
        { provide: getModelToken(GameServer.name), useValue: serverModel },
        { provide: getModelToken(GameServerPlayer.name), useValue: playerModel },
        { provide: getModelToken(GameServerTribe.name), useValue: tribeModel },
      ],
    }).compile();

    service = module.get(PlayersService);
  });

  function mockSearch(rows: unknown[]) {
    playerModel.aggregate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(rows),
    });
  }

  function pipeline(): Stage[] {
    return playerModel.aggregate.mock.calls[0][0] as Stage[];
  }

  it('joins the tribe name and map for a character name match in one pass', async () => {
    mockSearch([
      {
        ...playerRecord(),
        tribe: [{ _id: tribeDocId, name: 'Alpha' }],
        serverInfo: [{ mapName: 'TheIsland', port: 7777 }],
      },
    ]);

    const result = await service.search({ game: 'ark-ascended', characterName: 'Ada' });
    const stages = pipeline();
    const tribeLookup = stages.find((stage) => stage.$lookup?.from === 'tribes')?.$lookup;
    const serverLookup = stages.find((stage) => stage.$lookup?.from === 'game_servers')?.$lookup;
    const limitAt = stages.findIndex((stage) => stage.$limit !== undefined);
    const tribeAt = stages.findIndex((stage) => stage.$lookup?.from === 'tribes');
    const serverAt = stages.findIndex((stage) => stage.$lookup?.from === 'game_servers');
    const characterName = stages[0].$match?.characterName as RegExp;

    expect(playerModel.aggregate).toHaveBeenCalledTimes(1);
    expect(playerModel.find).not.toHaveBeenCalled();
    expect(tribeModel.find).not.toHaveBeenCalled();
    expect(serverModel.find).not.toHaveBeenCalled();
    expect(stages[0].$match?.game).toBe('ark-ascended');
    expect(characterName.test('ada')).toBe(true);
    expect(characterName.test('Bea')).toBe(false);
    expect(tribeAt).toBeGreaterThan(limitAt);
    expect(tribeLookup).toMatchObject({
      let: { playerServer: '$server', tribeId: '$tribeId', game: '$game' },
      as: 'tribe',
    });
    expect(tribeLookup?.pipeline).toEqual(
      expect.arrayContaining([
        { $match: { $expr: { $eq: ['$tribeId', '$$tribeId'] } } },
        { $project: { _id: 1, name: 1 } },
        { $limit: 1 },
      ])
    );
    expect(stages).toEqual(
      expect.arrayContaining([{ $sort: { fileUpdated: -1, _id: -1 } }, { $skip: 0 }, { $limit: SEARCH_PAGE_DEFAULT_LIMIT }])
    );
    expect(serverAt).toBeGreaterThan(limitAt);
    expect(serverLookup).toMatchObject({
      localField: 'server',
      foreignField: '_id',
      as: 'serverInfo',
    });
    expect(result).toEqual([
      {
        id: playerDocId,
        serverId,
        game: 'ark-ascended',
        mapName: 'TheIsland',
        port: 7777,
        playerId: 1001,
        characterName: 'Ada',
        playerName: 'AdaSteam',
        level: 80,
        steamId: '76561198000000000',
        eosId: 'eos-1',
        tribeId: 9,
        tribeName: 'Alpha',
        tribeDocumentId: tribeDocId,
        fileUpdated: collectedAt,
      },
    ]);
    await expect(toDto(PlayerLookupResponseDto, result)).resolves.toHaveLength(1);
  });

  it('omits game when the query does not include it', async () => {
    mockSearch([]);

    await service.search({ characterName: 'Ada' });

    expect(pipeline()[0].$match?.game).toBeUndefined();
    expect(pipeline()[0].$match?.characterName).toEqual(expect.any(RegExp));
  });

  it('matches playerId on the player document', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', playerId: 1001 });

    expect(pipeline()[0].$match).toEqual({ game: 'ark-ascended', playerId: 1001 });
    expect(pipeline().some((stage) => stage.$match?.['tribe.name'])).toBe(false);
  });

  it('inner-joins tribes only when tribe.name is set', async () => {
    mockSearch([
      {
        ...playerRecord(),
        tribe: [{ _id: tribeDocId, name: 'Alpha' }],
        serverInfo: [serverRecord()],
      },
    ]);

    const result = await service.search({ game: 'ark-ascended', tribe: { name: 'Alpha' } });
    const stages = pipeline();
    const limitAt = stages.findIndex((stage) => stage.$limit !== undefined);
    const tribeAt = stages.findIndex((stage) => stage.$lookup?.from === 'tribes');
    const serverAt = stages.findIndex((stage) => stage.$lookup?.from === 'game_servers');
    const pattern = stages.find((stage) => stage.$match?.['tribe.name'])?.$match?.['tribe.name'] as RegExp;

    expect(tribeAt).toBeLessThan(limitAt);
    expect(serverAt).toBeGreaterThan(limitAt);
    expect(stages.filter((stage) => stage.$lookup?.from === 'tribes')).toHaveLength(1);
    expect(pattern.test('Alpha')).toBe(true);
    expect(pattern.test('beta')).toBe(false);
    expect(result[0].tribeName).toBe('Alpha');
    expect(result[0].characterName).toBe('Ada');
  });

  it('inner-joins servers only when server.mapName is set', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', characterName: 'Ada', server: { mapName: 'TheIsland' } });

    const stages = pipeline();
    const limitAt = stages.findIndex((stage) => stage.$limit !== undefined);
    const tribeAt = stages.findIndex((stage) => stage.$lookup?.from === 'tribes');
    const serverAt = stages.findIndex((stage) => stage.$lookup?.from === 'game_servers');
    const pattern = stages.find((stage) => stage.$match?.['serverInfo.mapName'])?.$match?.['serverInfo.mapName'] as RegExp;

    expect(stages[0].$match?.characterName).toEqual(expect.any(RegExp));
    expect(serverAt).toBeLessThan(limitAt);
    expect(tribeAt).toBeGreaterThan(limitAt);
    expect(stages.filter((stage) => stage.$lookup?.from === 'game_servers')).toHaveLength(1);
    expect(pattern.test('theisland')).toBe(true);
    expect(pattern.test('Ragnarok')).toBe(false);
  });

  it('returns a null tribe when tribeId is null', async () => {
    mockSearch([
      {
        ...playerRecord({ tribeId: null }),
        tribe: [],
        serverInfo: [serverRecord()],
      },
    ]);

    const result = await service.search({ game: 'ark-ascended', characterName: 'Ada' });

    expect(playerModel.aggregate).toHaveBeenCalledTimes(1);
    expect(result[0].tribeId).toBeNull();
    expect(result[0].tribeName).toBeNull();
    expect(result[0].tribeDocumentId).toBeNull();
    expect(result[0].mapName).toBe('TheIsland');
  });

  it('escapes regex metacharacters in the search term', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', characterName: 'a.b' });

    const pattern = pipeline()[0].$match?.characterName as RegExp;

    expect(pattern.test('a.b')).toBe(true);
    expect(pattern.test('axb')).toBe(false);
    expect(pattern.flags).toContain('i');
    expect(pattern.test('A.B')).toBe(true);
  });

  it('lists a game page when no search field is set', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended' });

    const stages = pipeline();
    const sortAt = stages.findIndex((stage) => stage.$sort !== undefined);
    const skipAt = stages.findIndex((stage) => stage.$skip !== undefined);
    const limitAt = stages.findIndex((stage) => stage.$limit !== undefined);

    expect(stages[0].$match).toEqual({ game: 'ark-ascended' });
    expect(sortAt).toBeLessThan(skipAt);
    expect(skipAt).toBeLessThan(limitAt);
    expect(stages[sortAt].$sort).toEqual({ fileUpdated: -1, _id: -1 });
    expect(stages[skipAt].$skip).toBe(0);
    expect(stages[limitAt].$limit).toBe(SEARCH_PAGE_DEFAULT_LIMIT);
  });

  it('keeps atlas players with a non-empty steamId when identified is true', async () => {
    mockSearch([]);

    await service.search({ game: 'atlas', identified: true });

    expect(pipeline()[0].$match).toEqual({
      $and: [{ game: 'atlas' }, { steamId: { $type: 'string', $ne: '' } }],
    });
  });

  it('keeps ark-evolved players with a non-empty steamId when identified is true', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-evolved', identified: true });

    expect(pipeline()[0].$match).toEqual({
      $and: [{ game: 'ark-evolved' }, { steamId: { $type: 'string', $ne: '' } }],
    });
  });

  it('keeps ark-ascended players with a non-empty eosId when identified is true', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', identified: true });

    expect(pipeline()[0].$match).toEqual({
      $and: [{ game: 'ark-ascended' }, { eosId: { $type: 'string', $ne: '' } }],
    });
  });

  it('matches nothing for an unknown game when identified is true', async () => {
    mockSearch([]);

    await service.search({ game: 'conan', identified: true });

    expect(pipeline()[0].$match).toEqual({
      $and: [{ game: 'conan' }, { _id: { $in: [] } }],
    });
  });

  it('applies the per-game identifier rule when identified is true and game is omitted', async () => {
    mockSearch([]);

    await service.search({ identified: true });

    expect(pipeline()[0].$match).toEqual({
      $or: [
        { game: { $in: ['atlas', 'ark-evolved'] }, steamId: { $type: 'string', $ne: '' } },
        { game: 'ark-ascended', eosId: { $type: 'string', $ne: '' } },
      ],
    });
  });

  it('keeps q and pagination when identified is true', async () => {
    mockSearch([]);

    await service.search({ game: 'atlas', q: 'Ada', identified: true, offset: 25, limit: 25 });

    const match = pipeline()[0].$match as { $and: Array<Record<string, unknown>> };
    const skipAt = pipeline().findIndex((stage) => stage.$skip !== undefined);

    expect(match.$and[0].game).toBe('atlas');
    expect(match.$and[0].$or).toEqual([
      { characterName: expect.any(RegExp) },
      { playerName: expect.any(RegExp) },
    ]);
    expect(match.$and[1]).toEqual({ steamId: { $type: 'string', $ne: '' } });
    expect(pipeline()[skipAt].$skip).toBe(25);
    expect(pipeline()[skipAt + 1].$limit).toBe(25);
  });

  it('does not add an identifier match when identified is omitted or false', async () => {
    mockSearch([]);

    await service.search({ game: 'atlas' });

    expect(pipeline()[0].$match).toEqual({ game: 'atlas' });

    mockSearch([]);
    playerModel.aggregate.mockClear();

    await service.search({ game: 'atlas', identified: false });

    expect(pipeline()[0].$match).toEqual({ game: 'atlas' });
  });

  it('ors a typed term across name fields and then skips', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', q: ' Ada ', offset: 25, limit: 25 });

    const or = pipeline()[0].$match?.$or as Array<Record<string, RegExp>>;
    const skipAt = pipeline().findIndex((stage) => stage.$skip !== undefined);

    expect(or).toHaveLength(2);
    expect(or[0].characterName.test('ada')).toBe(true);
    expect(or[1].playerName.test('Ada')).toBe(true);
    expect(pipeline()[0].$match?.characterName).toBeUndefined();
    expect(skipAt).toBeGreaterThan(0);
    expect(pipeline()[skipAt].$skip).toBe(25);
    expect(pipeline()[skipAt + 1].$limit).toBe(25);
  });

  it('adds steam id and skips player id for a 17 digit term', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-evolved', q: '76561198000000000' });

    const or = pipeline()[0].$match?.$or as Array<Record<string, unknown>>;

    expect(or.map((clause) => Object.keys(clause)[0])).toEqual(['characterName', 'playerName', 'steamId']);
    expect((or[2].steamId as RegExp).test('76561198000000000')).toBe(true);
  });

  it('adds an exact player id for a safe integer term', async () => {
    mockSearch([]);

    await service.search({ game: 'ark-ascended', q: '1001' });

    const or = pipeline()[0].$match?.$or as Array<Record<string, unknown>>;

    expect(or).toEqual([{ characterName: expect.any(RegExp) }, { playerName: expect.any(RegExp) }, { playerId: 1001 }]);
  });

  it('adds eos id for 32 hex characters', async () => {
    mockSearch([]);

    const eosId = 'a'.repeat(32);

    await service.search({ game: 'atlas', q: eosId });

    const or = pipeline()[0].$match?.$or as Array<Record<string, unknown>>;

    expect(or.map((clause) => Object.keys(clause)[0])).toEqual(['characterName', 'playerName', 'eosId']);
    expect((or[2].eosId as RegExp).test(eosId)).toBe(true);
  });

  it('joins Atlas search tribes by clusterKey when the player server is null', async () => {
    mockSearch([
      {
        ...playerRecord({
          server: null,
          game: 'atlas',
          clusterKey: 'pve',
        }),
        tribe: [{ _id: tribeDocId, name: 'Company' }],
        serverInfo: [],
      },
    ]);

    const result = await service.search({ game: 'atlas' });
    const stages = pipeline();
    const tribeLookup = stages.find((stage) => stage.$lookup?.from === 'tribes')?.$lookup;

    expect(stages[0].$match).toEqual({ game: 'atlas' });
    expect(tribeLookup).toMatchObject({
      let: { playerServer: '$server', tribeId: '$tribeId', game: '$game', clusterKey: '$clusterKey' },
      as: 'tribe',
    });
    expect(tribeLookup?.pipeline).toEqual(
      expect.arrayContaining([
        { $match: { $expr: { $eq: ['$tribeId', '$$tribeId'] } } },
        {
          $match: {
            $expr: {
              $cond: [
                { $eq: ['$$game', 'atlas'] },
                {
                  $and: [
                    { $eq: ['$clusterKey', '$$clusterKey'] },
                    { $ne: ['$$clusterKey', null] },
                    { $ne: ['$$clusterKey', ''] },
                  ],
                },
                { $eq: ['$server', '$$playerServer'] },
              ],
            },
          },
        },
        { $project: { _id: 1, name: 1 } },
        { $limit: 1 },
      ])
    );
    expect(result[0]).toMatchObject({
      id: playerDocId,
      game: 'atlas',
      tribeId: 9,
      tribeName: 'Company',
      tribeDocumentId: tribeDocId,
    });
    expect(result[0].serverId).toBeUndefined();
    expect(result[0].mapName).toBeUndefined();
  });

  it('loads one player by document id', async () => {
    playerModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(playerRecord()) });
    serverModel.find.mockReturnValue({ exec: jest.fn().mockResolvedValue([serverRecord()]) });
    tribeModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([{ _id: tribeDocId, server: serverId, tribeId: 9, name: 'Alpha' }]),
    });

    const result = await service.getById(playerDocId);

    expect(playerModel.findById).toHaveBeenCalledWith(playerDocId);
    expect(playerModel.aggregate).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      id: playerDocId,
      serverId,
      playerId: 1001,
      characterName: 'Ada',
      tribeName: 'Alpha',
      tribeDocumentId: tribeDocId,
      mapName: 'TheIsland',
      port: 7777,
    });
  });

  it('throws when the player does not exist', async () => {
    playerModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await expect(service.getById(playerDocId)).rejects.toBeInstanceOf(NotFoundException);
    expect(serverModel.find).not.toHaveBeenCalled();
  });

  it('finds an Atlas tribe name when the player and tribe servers differ', async () => {
    const gridB3 = '507f1f77bcf86cd799439021';
    const gridF6 = '507f1f77bcf86cd799439022';
    const atlasPlayer = playerRecord({
      server: gridB3,
      game: 'atlas',
      clusterKey: 'pve',
      tribeId: 9,
    });
    const b3Server = { _id: gridB3, port: 27000, mapName: 'B3', game: 'atlas', clusterKey: 'pve' };
    const f6Server = { _id: gridF6, port: 27001, mapName: 'F6', game: 'atlas', clusterKey: 'pve' };

    playerModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(atlasPlayer) });
    serverModel.find
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue([b3Server]) })
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue([b3Server, f6Server]) });
    tribeModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([
        { _id: tribeDocId, server: gridF6, tribeId: 9, name: 'Company', game: 'atlas', clusterKey: 'pve' },
      ]),
    });

    const result = await service.getById(playerDocId);

    expect(tribeModel.find).toHaveBeenCalledWith(
      {
        $or: [
          {
            game: 'atlas',
            clusterKey: 'pve',
            tribeId: 9,
          },
        ],
      },
      { tribeLogs: 0 }
    );
    expect(result).toMatchObject({
      id: playerDocId,
      serverId: gridB3,
      game: 'atlas',
      tribeName: 'Company',
      tribeDocumentId: tribeDocId,
      mapName: 'B3',
      port: 27000,
    });
  });

  it('joins an Atlas tribe for a player with no current grid', async () => {
    const atlasPlayer = playerRecord({
      server: null,
      game: 'atlas',
      clusterKey: 'pve',
      tribeId: 9,
    });

    playerModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(atlasPlayer) });
    tribeModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([
        { _id: tribeDocId, server: null, tribeId: 9, name: 'Company', game: 'atlas', clusterKey: 'pve' },
      ]),
    });

    const result = await service.getById(playerDocId);

    expect(serverModel.find).not.toHaveBeenCalledWith({ game: 'atlas' });
    expect(tribeModel.find).toHaveBeenCalledWith(
      {
        $or: [{ game: 'atlas', clusterKey: 'pve', tribeId: 9 }],
      },
      { tribeLogs: 0 }
    );
    expect(result).toMatchObject({
      id: playerDocId,
      game: 'atlas',
      tribeName: 'Company',
      tribeDocumentId: tribeDocId,
    });
    expect(result.serverId).toBeUndefined();
    expect(result.mapName).toBeUndefined();
  });
});
