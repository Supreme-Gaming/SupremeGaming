import Redis from 'ioredis';
import { ConnectionOptions, Queue, QueueEvents, Worker } from 'bullmq';

import { atlasClusterLeaderKey, atlasClusterQueueName, hostAgentQueueOptions, hostAgentWorkerOptions } from './queue';
import type { AtlasClusterJobData } from './queue';

export const ATLAS_LEADER_TTL_MS = 15_000;
export const ATLAS_LEADER_REFRESH_MS = 5_000;

export interface AtlasLeaderStore {
  tryAcquire(clusterKey: string, agentId: string, ttlMs: number): Promise<boolean>;
  refresh(clusterKey: string, agentId: string, ttlMs: number): Promise<boolean>;
  release(clusterKey: string, agentId: string): Promise<void>;
  close(): Promise<void>;
}

const REFRESH_SCRIPT = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('PEXPIRE', KEYS[1], ARGV[2])
end
return 0
`;

const RELEASE_SCRIPT = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`;

/** Redis lock so at most one agent per cluster scrapes Atlas Redis. */
export class RedisAtlasLeaderStore implements AtlasLeaderStore {
  constructor(private readonly redis: Redis) {}

  public async tryAcquire(clusterKey: string, agentId: string, ttlMs: number): Promise<boolean> {
    const result = await this.redis.set(atlasClusterLeaderKey(clusterKey), agentId, 'PX', ttlMs, 'NX');

    if (result === 'OK') {
      return true;
    }

    return this.refresh(clusterKey, agentId, ttlMs);
  }

  public async refresh(clusterKey: string, agentId: string, ttlMs: number): Promise<boolean> {
    const refreshed = await this.redis.eval(REFRESH_SCRIPT, 1, atlasClusterLeaderKey(clusterKey), agentId, String(ttlMs));

    return refreshed === 1;
  }

  public async release(clusterKey: string, agentId: string): Promise<void> {
    await this.redis.eval(RELEASE_SCRIPT, 1, atlasClusterLeaderKey(clusterKey), agentId);
  }

  public async close(): Promise<void> {
    await this.redis.quit();
  }
}

export function createAtlasLeaderStore(connection: ConnectionOptions): RedisAtlasLeaderStore {
  if (!('host' in connection) || typeof connection.host !== 'string') {
    throw new Error('Atlas cluster election requires a Redis host');
  }

  const port = 'port' in connection && typeof connection.port === 'number' ? connection.port : 6379;

  return new RedisAtlasLeaderStore(new Redis({ host: connection.host, port }));
}

export function createAtlasClusterQueue(connection: ConnectionOptions, clusterKey: string): Queue<AtlasClusterJobData> {
  return new Queue<AtlasClusterJobData>(atlasClusterQueueName(clusterKey), hostAgentQueueOptions(connection));
}

export function createAtlasClusterWorker(
  connection: ConnectionOptions,
  clusterKey: string,
  processor: (job: import('bullmq').Job<AtlasClusterJobData>) => Promise<unknown>
): Worker<AtlasClusterJobData> {
  return new Worker<AtlasClusterJobData>(atlasClusterQueueName(clusterKey), processor, hostAgentWorkerOptions(connection));
}

export function createAtlasClusterQueueEvents(connection: ConnectionOptions, clusterKey: string): QueueEvents {
  return new QueueEvents(atlasClusterQueueName(clusterKey), { connection });
}
