import { FakeRedis } from './fake-redis';

describe('FakeRedis', () => {
  it('pages SCAN independently of COUNT and still returns MATCH hits', async () => {
    const redis = new FakeRedis({ scanPageSize: 1 });
    redis.setString('aaa:decoy', 'skip-me');
    redis.setHash('playerinfo:1001', { PlayerId: '1001' });

    const first = await redis.scan('0', 'MATCH', 'playerinfo:*');
    const second = await redis.scan(first[0], 'MATCH', 'playerinfo:*');

    expect(first[1]).toEqual([]);
    expect(second[1]).toEqual(['playerinfo:1001']);
    expect(second[0]).toBe('0');
  });

  it('pages HSCAN until the cursor returns to 0', async () => {
    const redis = new FakeRedis({ hscanPageSize: 2 });
    redis.setHash('playerinfo:1001', {
      PlayerId: '1001',
      PlayerName: 'Ada',
    });

    const first = await redis.hscan('playerinfo:1001', '0');
    const second = await redis.hscan('playerinfo:1001', first[0]);

    expect(first[1]).toEqual(['PlayerId', '1001']);
    expect(second[1]).toEqual(['PlayerName', 'Ada']);
    expect(second[0]).toBe('0');
  });

  it('returns the requested LRANGE page', async () => {
    const redis = new FakeRedis();
    redis.setList('tribedata.logs:9', ['a', 'b', 'c']);

    await expect(redis.lrange('tribedata.logs:9', 1, 2)).resolves.toEqual(['b', 'c']);
  });

  it('reads stored strings and returns null when a key is missing', async () => {
    const redis = new FakeRedis();
    redis.setString('PlayerDataId:1001', '76561198000000001');

    await expect(redis.get('PlayerDataId:1001')).resolves.toBe('76561198000000001');
    await expect(redis.get('missing')).resolves.toBeNull();
  });
});
