import { Queue, Worker, ConnectionOptions } from 'bullmq';
import { Socket } from 'socket.io-client';

import { buildRegistrationPayload } from '../agent';
import {
  agentQueueName,
  hostAgentQueueOptions,
  hostAgentWorkerOptions,
  HOST_AGENT_HEARTBEAT_QUEUE,
  pruneFinishedJobs,
} from '../jobs/queue';

const SCHEDULER_ID = 'heartbeat';
const HEARTBEAT_INTERVAL_MS = 5000;

export async function startHeartbeatScheduler(
  socket: Socket,
  key: string,
  connection: ConnectionOptions
): Promise<{ queue: Queue; worker: Worker }> {
  const queueName = agentQueueName(HOST_AGENT_HEARTBEAT_QUEUE, key);
  const queue = new Queue(queueName, hostAgentQueueOptions(connection));

  const worker = new Worker(
    queueName,
    async () => {
      const payload = await buildRegistrationPayload(key);
      socket.emit('heartbeat', payload);
    },
    hostAgentWorkerOptions(connection)
  );

  worker.on('failed', (job, err) => {
    console.error(`[agent] Heartbeat job ${job?.id} failed:`, err.message);
  });

  await pruneFinishedJobs(queue);
  await queue.upsertJobScheduler(SCHEDULER_ID, { every: HEARTBEAT_INTERVAL_MS }, { name: 'heartbeat' });

  console.log(`[agent] Heartbeat scheduler started (every ${HEARTBEAT_INTERVAL_MS}ms)`);

  return { queue, worker };
}

export async function stopHeartbeatScheduler(queue: Queue, worker: Worker): Promise<void> {
  await worker.close();
  await queue.close();
  console.log('[agent] Heartbeat scheduler stopped');
}
