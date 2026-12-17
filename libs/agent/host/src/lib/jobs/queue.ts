import { ConnectionOptions, Processor, Queue, Worker } from 'bullmq';

import { AGENT_JOB_TYPES } from '@supremegaming/agent/core';

export const HOST_AGENT_JOBS_QUEUE = 'host-agent-jobs';
export const HOST_AGENT_HEARTBEAT_QUEUE = 'host-agent-heartbeat';
export const COLLECT_GAME_DATA_JOB = AGENT_JOB_TYPES.COLLECT_GAME_DATA;
export const DEFAULT_GAME_DATA_INTERVAL_MS = 300_000;

/** BullMQ queue names are global in Redis. A colon is reserved as a key separator. */
export function agentQueueName(base: string, agentId: string): string {
  return `${base}__${agentId.replace(/:/g, '_')}`;
}

export interface CollectGameDataJobData {
  job: typeof AGENT_JOB_TYPES.COLLECT_GAME_DATA;
  serverId: string;
  game: string;
  serverDirectory: string;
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

export function createHostAgentJobsQueue(
  connection: ConnectionOptions,
  agentId: string
): Queue<CollectGameDataJobData> {
  return new Queue<CollectGameDataJobData>(agentQueueName(HOST_AGENT_JOBS_QUEUE, agentId), { connection });
}

export function createHostAgentJobsWorker(
  connection: ConnectionOptions,
  agentId: string,
  processor: Processor<CollectGameDataJobData>
): Worker<CollectGameDataJobData> {
  return new Worker<CollectGameDataJobData>(agentQueueName(HOST_AGENT_JOBS_QUEUE, agentId), processor, { connection });
}
