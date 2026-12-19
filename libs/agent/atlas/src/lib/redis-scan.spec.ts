import { scanHash, scanKeys, type AtlasRedisClient } from './redis-scan';

function redisWithPages(pages: {
  scan?: Array<[string, string[]]>;
  hscan?: Record<string, Array<[string, string[]]>>;
}): AtlasRedisClient {
  const scanPages = [...(pages.scan ?? [])];
  const hscanPages = Object.fromEntries(Object.entries(pages.hscan ?? {}).map(([key, value]) => [key, [...value]]));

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
