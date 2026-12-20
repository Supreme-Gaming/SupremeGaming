# utilities-redis

Shared Redis helpers (`@supremegaming/utilities/redis`).

## Scan helpers

`scanKeys`, `scanHash`, and `scanList` walk Redis until the full result is read. `SCAN` and `HSCAN` continue until the cursor returns to `0`. `COUNT` is a hint, and empty `MATCH` pages still continue. `LRANGE` walks the list in pages until a short page.

```ts
import { scanHash, scanKeys, scanList, type RedisScanClient } from '@supremegaming/utilities/redis';

const keys = await scanKeys(redis, 'playerinfo:*');
const hash = await scanHash(redis, keys[0]);
const logs = await scanList(redis, 'tribedata.logs:9');
```

`RedisScanClient` is the subset of ioredis used by these helpers.

## FakeRedis

In-memory Redis stand-in for unit tests. It paginates `SCAN` and `HSCAN` independently of `COUNT`, and `LRANGE` returns the requested range.

```ts
import { FakeRedis } from '@supremegaming/utilities/redis/testing';

const redis = new FakeRedis({ scanPageSize: 1, hscanPageSize: 2 });
redis.setHash('playerinfo:1001', { PlayerId: '1001' });
```

## Running unit tests

Run `nx test utilities-redis` to execute the unit tests via [Jest](https://jestjs.io).
