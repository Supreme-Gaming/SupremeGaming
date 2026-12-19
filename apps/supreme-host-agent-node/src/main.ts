import { io, Socket } from 'socket.io-client';
import { Queue, Worker } from 'bullmq';

import {
  AgentCredentialManager,
  JobManager,
  attachCommandHandlers,
  attachConfigurationHandler,
  attachSocketAuthRecovery,
  buildRegistrationPayload,
  createHostAgentJobsQueue,
  createHostAgentJobsWorker,
  gameDataIntervalMs,
  hostSocketAuth,
  pruneFinishedJobs,
  startHeartbeatScheduler,
  stopHeartbeatScheduler,
} from '@supremegaming/agent/host';

import { applyAgentConfig, scrubRegistrationToken, socketConnectionTarget } from './config';

(async () => {
  let config: ReturnType<typeof applyAgentConfig>;

  try {
    config = applyAgentConfig();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[agent] ${message}`);
    process.exit(1);
  }

  if (config.configPath) {
    console.log(`[agent] Loaded config from ${config.configPath}`);
  }

  const agentId = process.env.AGENT_ID || process.env.AGENT_KEY;
  const apiUrl = process.env.API_URL;
  const redisHost = process.env.REDIS_HOST || 'localhost';
  const redisPort = parseInt(process.env.REDIS_PORT || '6379', 10);

  if (!agentId) {
    console.error('[agent] AGENT_ID (or AGENT_KEY) environment variable is required');
    process.exit(1);
  }

  if (!apiUrl) {
    console.error('[agent] API_URL environment variable is required');
    process.exit(1);
  }

  const redisConnection = { host: redisHost, port: redisPort };
  let heartbeat: { queue: Queue; worker: Worker } | null = null;
  let jobsWorker: Worker | null = null;

  const credManager = new AgentCredentialManager(apiUrl, agentId, config.dataDir);
  await credManager.init();
  scrubRegistrationToken(config.configPath);

  const jobsQueue = createHostAgentJobsQueue(redisConnection, agentId);
  await pruneFinishedJobs(jobsQueue);
  const jobManager = new JobManager({
    queue: jobsQueue,
    apiUrl,
    getAccessToken: () => credManager.getAccessToken(),
    intervalMs: gameDataIntervalMs(),
    agentId,
    redis: redisConnection,
  });

  const socketTarget = socketConnectionTarget(apiUrl);

  console.log(`[agent] Connecting to ${socketTarget.url} (path ${socketTarget.path})`);

  const socketAuth = hostSocketAuth(
    agentId,
    () => credManager.getAccessToken(),
    () => credManager.refresh()
  );

  const socket: Socket = io(socketTarget.url, {
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000,
    path: socketTarget.path,
    auth: socketAuth,
  });
  attachCommandHandlers(socket, jobManager);
  attachConfigurationHandler(socket, jobManager, agentId);

  socket.on('connect', async () => {
    socketAuth.onConnect();
    console.log(`[agent] Connected to server (socket id: ${socket.id})`);

    try {
      const payload = await buildRegistrationPayload(agentId);
      socket.emit('register', payload);
    } catch (err) {
      console.error('[agent] Failed to build registration payload:', err);
    }
  });

  socket.on('registered', async (data) => {
    console.log('[agent] Registration acknowledged:', data);

    if (heartbeat) {
      await stopHeartbeatScheduler(heartbeat.queue, heartbeat.worker);
    }

    heartbeat = await startHeartbeatScheduler(socket, agentId, redisConnection);

    if (jobsWorker) {
      await jobsWorker.close();
    }

    jobsWorker = createHostAgentJobsWorker(redisConnection, agentId, (job) => jobManager.processJob(job));

    jobsWorker.on('failed', (job, err) => {
      console.error(`[agent] Job ${job?.id} failed:`, err.message);
    });

    console.log('[agent] Game-data jobs worker started');
  });

  socket.on('heartbeat-ack', (data) => {
    console.log('[agent] Heartbeat acknowledged:', data.timestamp);
  });

  socket.on('disconnect', async (reason) => {
    console.warn(`[agent] Disconnected: ${reason}`);

    if (heartbeat) {
      await stopHeartbeatScheduler(heartbeat.queue, heartbeat.worker);
      heartbeat = null;
    }

    if (jobsWorker) {
      await jobsWorker.close();
      jobsWorker = null;
      console.log('[agent] Game-data jobs worker stopped');
    }

    await jobManager.close();
  });

  socket.on('connect_error', (err) => {
    console.error(`[agent] Connection error (${socketTarget.url}, path ${socketTarget.path}):`, err.message);
  });

  attachSocketAuthRecovery(socket, () => credManager.refresh());
})();
