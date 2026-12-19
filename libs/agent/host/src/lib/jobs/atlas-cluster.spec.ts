import Redis from 'ioredis';

import { createAtlasLeaderStore, RedisAtlasLeaderStore } from './atlas-cluster';
import { atlasClusterLeaderKey, atlasClusterQueueName } from './queue';

jest.mock('ioredis', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    set: jest.fn(),
    eval: jest.fn(),
    quit: jest.fn(),
  })),
}));

describe('atlasClusterQueueName', () => {
  it('rejects cluster keys that contain a colon', () => {
    expect(() => atlasClusterQueueName('sea:1')).toThrow(/cannot be used as a queue name/);
  });

  it('namespaces the shared cluster queue', () => {
    expect(atlasClusterQueueName('supreme-atlas')).toBe('atlas-cluster-jobs__supreme-atlas');
  });
});

describe('RedisAtlasLeaderStore', () => {
  const redis = {
    set: jest.fn(),
    eval: jest.fn(),
    quit: jest.fn(),
  };

  let store: RedisAtlasLeaderStore;

  beforeEach(() => {
    jest.resetAllMocks();
    store = new RedisAtlasLeaderStore(redis as never);
  });

  it('acquires the lock when Redis SET NX succeeds', async () => {
    redis.set.mockResolvedValue('OK');

    await expect(store.tryAcquire('supreme-atlas', 'agent-1', 15_000)).resolves.toBe(true);
    expect(redis.set).toHaveBeenCalledWith(atlasClusterLeaderKey('supreme-atlas'), 'agent-1', 'PX', 15_000, 'NX');
    expect(redis.eval).not.toHaveBeenCalled();
  });

  it('refreshes the lock when this agent already holds it', async () => {
    redis.set.mockResolvedValue(null);
    redis.eval.mockResolvedValue(1);

    await expect(store.tryAcquire('supreme-atlas', 'agent-1', 15_000)).resolves.toBe(true);
  });

  it('does not become leader when another agent holds the lock', async () => {
    redis.set.mockResolvedValue(null);
    redis.eval.mockResolvedValue(0);

    await expect(store.tryAcquire('supreme-atlas', 'agent-2', 15_000)).resolves.toBe(false);
  });
});

describe('createAtlasLeaderStore', () => {
  it('opens the leader client with the full BullMQ Redis connection', () => {
    createAtlasLeaderStore({ host: 'redis.internal', port: 6380, password: 'secret' });

    expect(Redis).toHaveBeenCalledWith({ host: 'redis.internal', port: 6380, password: 'secret' });
  });
});
