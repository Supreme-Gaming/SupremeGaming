import { ConnectionOptions, Processor, Queue, QueueOptions, Worker, WorkerOptions } from 'bullmq';

import { AGENT_JOB_TYPES } from '@supremegaming/agent/core';

export const HOST_AGENT_JOBS_QUEUE = 'host-agent-jobs';
export const HOST_AGENT_HEARTBEAT_QUEUE = 'host-agent-heartbeat';
export const ATLAS_CLUSTER_JOBS_QUEUE = 'atlas-cluster-jobs';
export const COLLECT_GAME_DATA_JOB = AGENT_JOB_TYPES.COLLECT_GAME_DATA;
export const DEFAULT_GAME_DATA_INTERVAL_MS = 300_000;
export const DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS = 900_000;

/** BullMQ `KeepJobs.age` is seconds. `Queue.clean` grace is milliseconds. */
export const FAILED_JOB_MAX_AGE_SECONDS = 24 * 60 * 60;
export const FAILED_JOB_MAX_COUNT = 100;

/**
 * Successful jobs are removed immediately.
 * Failures stay for a day, and never more than {@link FAILED_JOB_MAX_COUNT}.
 */
export const finishedJobRetention = {
  removeOnComplete: { count: 0 },
  removeOnFail: { age: FAILED_JOB_MAX_AGE_SECONDS, count: FAILED_JOB_MAX_COUNT },
} as const;

/** BullMQ queue names are global in Redis. A colon is reserved as a key separator. */
export function agentQueueName(base: string, agentId: string): string {
  if (agentId.includes(':')) {
    throw new Error(`Agent id '${agentId}' cannot be used as a queue name because it contains ':'`);
  }

  return `${base}__${agentId}`;
}

/** Cluster keys share BullMQ queues across agents. A colon is reserved as a key separator. */
export function atlasClusterQueueName(clusterKey: string): string {
  if (clusterKey.includes(':')) {
    throw new Error(`Atlas cluster key '${clusterKey}' cannot be used as a queue name because it contains ':'`);
  }

  return `${ATLAS_CLUSTER_JOBS_QUEUE}__${clusterKey}`;
}

export function atlasClusterSchedulerId(clusterKey: string): string {
  return `${COLLECT_GAME_DATA_JOB}-atlas-${clusterKey}`;
}

export function atlasClusterLeaderKey(clusterKey: string): string {
  return `atlas-cluster-leader__${clusterKey}`;
}

export interface CollectGameDataJobData {
  job: typeof AGENT_JOB_TYPES.COLLECT_GAME_DATA;
  serverId: string;
  game: string;
  serverDirectory: string;
  requestId?: string;
  trigger: 'schedule' | 'on-demand';
}

export interface AtlasClusterJobData {
  job: typeof AGENT_JOB_TYPES.COLLECT_GAME_DATA;
  clusterKey: string;
  serverId: string;
  game: string;
  requestId?: string;
  trigger: 'schedule' | 'on-demand';
}

export function collectGameDataSchedulerId(serverId: string): string {
  return `${COLLECT_GAME_DATA_JOB}:${serverId}`;
}

export function gameDataIntervalMs(env: NodeJS.ProcessEnv = process.env): number {
  const parsed = parseInt(env.GAME_DATA_INTERVAL_MS || String(DEFAULT_GAME_DATA_INTERVAL_MS), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_GAME_DATA_INTERVAL_MS;
}

/** On-demand Atlas wait timeout. Independent of {@link gameDataIntervalMs}. */
export function gameDataCollectTimeoutMs(env: NodeJS.ProcessEnv = process.env): number {
  const parsed = parseInt(env.GAME_DATA_COLLECT_TIMEOUT_MS || String(DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS;
}

export function hostAgentQueueOptions(connection: ConnectionOptions): QueueOptions {
  return {
    connection,
    defaultJobOptions: finishedJobRetention,
  };
}

export function hostAgentWorkerOptions(connection: ConnectionOptions): WorkerOptions {
  return {
    connection,
    removeOnComplete: finishedJobRetention.removeOnComplete,
    removeOnFail: finishedJobRetention.removeOnFail,
  };
}

export function createHostAgentJobsQueue(connection: ConnectionOptions, agentId: string): Queue<CollectGameDataJobData> {
  return new Queue<CollectGameDataJobData>(
    agentQueueName(HOST_AGENT_JOBS_QUEUE, agentId),
    hostAgentQueueOptions(connection)
  );
}

export function createHostAgentJobsWorker(
  connection: ConnectionOptions,
  agentId: string,
  processor: Processor<CollectGameDataJobData>
): Worker<CollectGameDataJobData> {
  return new Worker<CollectGameDataJobData>(
    agentQueueName(HOST_AGENT_JOBS_QUEUE, agentId),
    processor,
    hostAgentWorkerOptions(connection)
  );
}

/**
 * Drop finished jobs already stored before retention was set.
 * New jobs are removed by {@link finishedJobRetention} as they finish.
 *
 * BullMQ treats a falsy `clean` limit as no cap, so `0` clears the whole set.
 */
export async function pruneFinishedJobs(queue: Pick<Queue, 'clean' | 'name'>): Promise<void> {
  const completed = await queue.clean(0, 0, 'completed');
  const failed = await queue.clean(FAILED_JOB_MAX_AGE_SECONDS * 1000, 0, 'failed');
  const removed = completed.length + failed.length;

  if (removed > 0) {
    console.log(
      `[agent] Pruned ${completed.length} completed and ${failed.length} failed job(s) from ${queue.name} (${removed} total)`
    );
  }
}
