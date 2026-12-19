import { scanHash, scanKeys, scanList, type AtlasRedisClient } from './redis-scan';

function redisWithPages(pages: {
  scan?: Array<[string, string[]]>;
  hscan?: Record<string, Array<[string, string[]]>>;
  lrange?: Record<string, string[][]>;
}): AtlasRedisClient {
  const scanPages = [...(pages.scan ?? [])];
  const hscanPages = Object.fromEntries(Object.entries(pages.hscan ?? {}).map(([key, value]) => [key, [...value]]));
  const lrangePages = Object.fromEntries(Object.entries(pages.lrange ?? {}).map(([key, value]) => [key, [...value]]));

  return {
    scan: jest.fn(async () => {
      const page = scanPages.shift();

      if (!page) {
        throw new Error('unexpected SCAN');
      }

      return page;
    }),
    hscan: jest.fn(async (key: string) => {
      const page = hscanPages[key]?.shift();

      if (!page) {
        throw new Error(`unexpected HSCAN for ${key}`);
      }

      return page;
    }),
    get: jest.fn(),
    lrange: jest.fn(async (key: string) => {
      const page = lrangePages[key]?.shift();

      if (!page) {
        throw new Error(`unexpected LRANGE for ${key}`);
      }

      return page;
    }),
    quit: jest.fn(),
  };
}

describe('scanKeys', () => {
  it('keeps scanning after an empty MATCH page and stops at cursor 0', async () => {
    const redis = redisWithPages({
      scan: [
        ['12', []],
        ['34', ['playerinfo:1']],
        ['0', ['playerinfo:2']],
      ],
    });

    await expect(scanKeys(redis, 'playerinfo:*')).resolves.toEqual(['playerinfo:1', 'playerinfo:2']);
    expect(redis.scan).toHaveBeenCalledTimes(3);
  });
});

describe('scanHash', () => {
  it('reads every HSCAN page', async () => {
    const redis = redisWithPages({
      hscan: {
        'playerinfo:1': [
          ['8', ['PlayerId', '11', 'PlayerName', 'Ada']],
          ['0', ['TribeID', '9']],
        ],
      },
    });

    await expect(scanHash(redis, 'playerinfo:1')).resolves.toEqual({
      PlayerId: '11',
      PlayerName: 'Ada',
      TribeID: '9',
    });
  });
});

describe('scanList', () => {
  it('reads every LRANGE page until a short page', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => `log-${index}`);
    const redis = redisWithPages({
      lrange: {
        'tribedata.logs:9': [firstPage, ['log-100']],
      },
    });

    await expect(scanList(redis, 'tribedata.logs:9')).resolves.toEqual([...firstPage, 'log-100']);
    expect(redis.lrange).toHaveBeenNthCalledWith(1, 'tribedata.logs:9', 0, 99);
    expect(redis.lrange).toHaveBeenNthCalledWith(2, 'tribedata.logs:9', 100, 199);
  });
});
