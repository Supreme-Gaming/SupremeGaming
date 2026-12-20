import { Redis } from 'ioredis';

import { FakeRedis } from '@supremegaming/utilities/redis/testing';

import { collectAtlasGameData, type AtlasRedisConfig } from './collect-atlas-game-data';

jest.mock('ioredis', () => ({
  Redis: jest.fn(),
}));

const redisMock = Redis as unknown as jest.Mock;
const config: AtlasRedisConfig = { host: '127.0.0.1', port: 6379, password: 'secret' };

describe('collectAtlasGameData', () => {
  let redis: FakeRedis;

  beforeEach(() => {
    redis = new FakeRedis({ scanPageSize: 1, hscanPageSize: 2 });
    redisMock.mockReset();
    redisMock.mockImplementation(() => redis);
    seedHappyPath(redis);
  });

  it('maps player and tribe hashes onto an atlas snapshot', async () => {
    const snapshot = await collectAtlasGameData(config, 'cluster-a');

    expect(redisMock).toHaveBeenCalledWith({ host: '127.0.0.1', port: 6379, password: 'secret' });
    expect(snapshot.game).toBe('atlas');
    expect(snapshot.clusterKey).toBe('cluster-a');
    expect(snapshot.collectedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(snapshot.players).toEqual([
      {
        playerId: 1001,
        characterName: 'Ada',
        steamId: '76561198000000001',
        tribeId: 9,
        fileUpdated: new Date(1767321845 * 1000).toISOString(),
        hostPort: '27000',
      },
    ]);
    expect(snapshot.tribes).toEqual([
      {
        tribeId: 9,
        name: 'Black Flag',
        ownerId: 1001,
        tribeLogs: [
          '{"tid":9,"ts":2,"gt":"Day 1","cat":"TL_JOIN","text":"Ada joined"}',
          '{"tid":9,"ts":1,"gt":"Day 1","cat":"TL_CREATE","text":"Ada founded"}',
        ],
      },
    ]);
    expect(redis.quitCalls).toBe(1);
  });

  it('keeps SteamId from PlayerDataId and does not overwrite it from playerserverinfo', async () => {
    redis.setHash('playerserverinfo:76561198000000001', {
      PlayerId: '999999',
      CurrentServerId: 'grid-1',
      FirstHomeServerId: 'grid-1',
    });

    const snapshot = await collectAtlasGameData(config, 'cluster-a');

    expect(snapshot.players[0].steamId).toBe('76561198000000001');
  });

  it('iterates SCAN across pages, including an empty MATCH page', async () => {
    const snapshot = await collectAtlasGameData(config, 'cluster-a');
    const playerScanCalls = redis.scanCalls.filter((call) => call.pattern === 'playerinfo:*');

    expect(playerScanCalls.length).toBeGreaterThan(1);
    expect(playerScanCalls.some((call) => call.keys.length === 0 && call.nextCursor !== '0')).toBe(true);
    expect(snapshot.players).toHaveLength(1);
    expect(snapshot.tribes).toHaveLength(1);
  });

  it('reads every hash field across HSCAN pages', async () => {
    await collectAtlasGameData(config, 'cluster-a');

    const playerHashScans = redis.hscanCalls.filter((call) => call.key === 'playerinfo:1001');

    expect(playerHashScans.length).toBeGreaterThan(1);
    expect(playerHashScans.at(-1)?.nextCursor).toBe('0');
  });

  it('reads every tribe log across LRANGE pages and stores an empty list when logs are missing', async () => {
    const logs = Array.from({ length: 150 }, (_, index) => `log-${index}`);
    redis.setList('tribedata.logs:9', logs);
    redis.setHash('tribedata:12', {
      TribeID: '12',
      TribeName: 'No Logs',
    });

    const snapshot = await collectAtlasGameData(config, 'cluster-a');
    const logReads = redis.lrangeCalls.filter((call) => call.key === 'tribedata.logs:9');

    expect(logReads).toEqual([
      { key: 'tribedata.logs:9', start: 0, stop: 99, count: 100 },
      { key: 'tribedata.logs:9', start: 100, stop: 199, count: 50 },
    ]);
    expect(snapshot.tribes.find((tribe) => tribe.tribeId === 9)).toEqual({
      tribeId: 9,
      name: 'Black Flag',
      ownerId: 1001,
      tribeLogs: logs,
    });
    expect(snapshot.tribes.find((tribe) => tribe.tribeId === 12)).toEqual({
      tribeId: 12,
      name: 'No Logs',
      tribeLogs: [],
    });
  });

  it('keeps a player without hostPort when CurrentServerId does not match a cluster server', async () => {
    redis.setHash('playerinfo:1002', {
      PlayerId: '1002',
      PlayerName: 'Grace',
      TribeID: '9',
      LastOnlineAt: '1767321845',
    });
    redis.setString('PlayerDataId:1002', '76561198000000002');
    redis.setHash('playerserverinfo:76561198000000002', {
      PlayerId: '1002',
      CurrentServerId: 'missing-grid',
    });

    const snapshot = await collectAtlasGameData(config, 'cluster-a');
    const grace = snapshot.players.find((player) => player.playerId === 1002);

    expect(snapshot.players.map((player) => player.playerId)).toEqual([1001, 1002]);
    expect(grace).toEqual({
      playerId: 1002,
      characterName: 'Grace',
      steamId: '76561198000000002',
      tribeId: 9,
      fileUpdated: new Date(1767321845 * 1000).toISOString(),
    });
  });

  it('collects players without SteamId or CurrentServerId and omits hostPort', async () => {
    redis.setHash('playerinfo:1003', {
      PlayerId: '1003',
      PlayerName: 'NoSteam',
      TribeID: '9',
    });
    redis.setHash('playerinfo:1004', {
      PlayerId: '1004',
      PlayerName: 'NoServer',
      TribeID: '9',
    });
    redis.setString('PlayerDataId:1004', '76561198000000004');
    redis.setHash('playerserverinfo:76561198000000004', {
      PlayerId: '1004',
    });

    const snapshot = await collectAtlasGameData(config, 'cluster-a');

    expect(snapshot.players).toEqual([
      {
        playerId: 1001,
        characterName: 'Ada',
        steamId: '76561198000000001',
        tribeId: 9,
        fileUpdated: new Date(1767321845 * 1000).toISOString(),
        hostPort: '27000',
      },
      {
        playerId: 1003,
        characterName: 'NoSteam',
        tribeId: 9,
      },
      {
        playerId: 1004,
        characterName: 'NoServer',
        steamId: '76561198000000004',
        tribeId: 9,
      },
    ]);
  });

  it('drops empty player hashes and rejects non-integer player and tribe ids', async () => {
    redis.setHash('playerinfo:empty', {});
    redis.setHash('playerinfo:bad', {
      PlayerId: 'abc',
      PlayerName: 'BadId',
      TribeID: '9',
    });
    redis.setHash('playerinfo:1005', {
      PlayerId: '1005',
      PlayerName: 'NoTribe',
      TribeID: 'nope',
      LastOnlineAt: '1767321845',
    });
    redis.setString('PlayerDataId:1005', '76561198000000005');
    redis.setHash('playerserverinfo:76561198000000005', {
      CurrentServerId: 'grid-1',
    });
    redis.setHash('tribedata:bad', {
      TribeID: '12.5',
      TribeName: 'Broken',
      TribeOwnerPlayerDataID: '1001',
    });

    const snapshot = await collectAtlasGameData(config, 'cluster-a');

    expect(snapshot.players).toEqual([
      {
        playerId: 1001,
        characterName: 'Ada',
        steamId: '76561198000000001',
        tribeId: 9,
        fileUpdated: new Date(1767321845 * 1000).toISOString(),
        hostPort: '27000',
      },
      {
        playerId: 1005,
        characterName: 'NoTribe',
        steamId: '76561198000000005',
        tribeId: null,
        fileUpdated: new Date(1767321845 * 1000).toISOString(),
        hostPort: '27000',
      },
    ]);
    expect(snapshot.tribes.map((tribe) => tribe.tribeId)).toEqual([9]);
  });

  it('stores a missing or zero player TribeID as null and omits fileUpdated when LastOnlineAt is missing', async () => {
    redis.setHash('playerinfo:1001', {
      PlayerId: '1001',
      PlayerName: 'Ada',
      TribeID: '0',
    });

    const snapshot = await collectAtlasGameData(config, 'cluster-a');

    expect(snapshot.players[0].tribeId).toBeNull();
    expect(snapshot.players[0].fileUpdated).toBeUndefined();
  });

  it('reads independent Redis keys concurrently', async () => {
    redis = new FakeRedis({ scanPageSize: 10, hscanPageSize: 20, delayMs: 20 });
    redisMock.mockImplementation(() => redis);
    seedHappyPath(redis);
    redis.setHash('playerinfo:1002', {
      PlayerId: '1002',
      PlayerName: 'Bea',
      TribeID: '9',
    });
    redis.setHash('tribedata:10', {
      TribeID: '10',
      TribeName: 'Second',
    });

    await collectAtlasGameData(config, 'cluster-a');

    expect(redis.maxInFlight).toBeGreaterThan(1);
    expect(redis.maxInFlight).toBeLessThanOrEqual(16);
  });

  it('throws when Redis host or port is missing', async () => {
    await expect(collectAtlasGameData({ host: '', port: 6379 }, 'cluster-a')).rejects.toThrow(
      'Atlas Redis host and port are required'
    );
    await expect(collectAtlasGameData({ host: '127.0.0.1' } as AtlasRedisConfig, 'cluster-a')).rejects.toThrow(
      'Atlas Redis host and port are required'
    );
    expect(redisMock).not.toHaveBeenCalled();
  });
});

function seedHappyPath(redis: FakeRedis): void {
  redis.setString('aaa:decoy', 'skip-me');
  redis.setHash('playerinfo:1001', {
    PlayerId: '1001',
    PlayerName: 'Ada',
    TribeID: '9',
    LastOnlineAt: '1767321845',
  });
  redis.setString('PlayerDataId:1001', '76561198000000001');
  redis.setHash('playerserverinfo:76561198000000001', {
    PlayerId: 'should-not-replace-steam',
    CurrentServerId: 'grid-1',
    FirstHomeServerId: 'grid-1',
    LogLineId: '42',
  });
  redis.setHash('cluster:grid-1', {
    ServerId: 'grid-1',
    Port: '27000',
  });
  redis.setHash('tribedata:9', {
    TribeID: '9',
    TribeOwnerPlayerDataID: '1001',
    TribeName: 'Black Flag',
    TribeAdmins: '[1001]',
    ClaimFlagPaintingId: '77',
  });
  redis.setList('tribedata.logs:9', [
    '{"tid":9,"ts":2,"gt":"Day 1","cat":"TL_JOIN","text":"Ada joined"}',
    '{"tid":9,"ts":1,"gt":"Day 1","cat":"TL_CREATE","text":"Ada founded"}',
  ]);
}
