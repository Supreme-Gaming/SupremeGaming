import { randomUUID } from 'crypto';
import { Worker } from 'worker_threads';

import { ConnectionOptions, Job, Queue, QueueEvents, UnrecoverableError, Worker as BullWorker } from 'bullmq';

import {
  AGENT_GAME_TYPES,
  AGENT_JOB_TYPES,
  type AgentCommandProgress,
  type AgentGameServerConfig,
  type AgentHostConfiguration,
  type CollectGameDataJobResult,
} from '@supremegaming/agent/core';
import { collectAtlasGameData } from '@supremegaming/agent/atlas';

import { AgentCommandError } from '../commands/errors';
import {
  ATLAS_LEADER_REFRESH_MS,
  ATLAS_LEADER_TTL_MS,
  createAtlasClusterQueue,
  createAtlasClusterQueueEvents,
  createAtlasClusterWorker,
  createAtlasLeaderStore,
  type AtlasLeaderStore,
} from './atlas-cluster';
import { runArkParse } from './collect-game-data/ark';
import {
  COLLECT_GAME_DATA_JOB,
  collectGameDataSchedulerId,
  CollectGameDataJobData,
  AtlasClusterJobData,
  DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS,
  DEFAULT_GAME_DATA_INTERVAL_MS,
  atlasClusterSchedulerId,
} from './queue';
import { uploadAtlasClusterSnapshot, uploadGameDataSnapshot } from './upload';

export interface JobManagerOptions {
  queue: Queue<CollectGameDataJobData>;
  apiUrl: string;
  getAccessToken: () => string;
  intervalMs?: number;
  collectTimeoutMs?: number;
  agentId?: string;
  redis?: ConnectionOptions;
  leaderStore?: AtlasLeaderStore;
  createClusterQueue?: typeof createAtlasClusterQueue;
  createClusterQueueEvents?: typeof createAtlasClusterQueueEvents;
  createClusterWorker?: typeof createAtlasClusterWorker;
}

const COLLECT_GAME_DATA_GAMES = new Set<string>([AGENT_GAME_TYPES.ARK_ASCENDED, AGENT_GAME_TYPES.ARK_EVOLVED]);

type CollectGameDataEligibility =
  | { eligible: true; serverDirectory: string }
  | {
      eligible: false;
      code: 'unsupported_game' | 'not_processing' | 'missing_directory';
      message: string;
    };

type AtlasCollectEligibility =
  | {
      eligible: true;
      clusterKey: string;
      atlasRedisHost: string;
      atlasRedisPort: number;
      atlasRedisPassword?: string;
    }
  | {
      eligible: false;
      code: 'unsupported_game' | 'not_processing' | 'missing_cluster' | 'missing_atlas_redis';
      message: string;
    };

interface AtlasClusterRuntime {
  clusterKey: string;
  queue: Queue<AtlasClusterJobData>;
  events: QueueEvents;
  worker: BullWorker<AtlasClusterJobData> | null;
  timer: NodeJS.Timeout;
  leader: boolean;
}

function collectGameDataEligibility(server: AgentGameServerConfig): CollectGameDataEligibility {
  if (!COLLECT_GAME_DATA_GAMES.has(server.game)) {
    return {
      eligible: false,
      code: 'unsupported_game',
      message: `Game '${server.game}' does not support collect-game-data`,
    };
  }

  if (server.shouldProcess !== true) {
    return {
      eligible: false,
      code: 'not_processing',
      message: `Game server '${String(server._id)}' is not set to process`,
    };
  }

  if (typeof server.serverDirectory !== 'string' || server.serverDirectory.length === 0) {
    return {
      eligible: false,
      code: 'missing_directory',
      message: `Game server '${String(server._id)}' has no serverDirectory`,
    };
  }

  return { eligible: true, serverDirectory: server.serverDirectory };
}

function atlasCollectEligibility(server: AgentGameServerConfig): AtlasCollectEligibility {
  if (server.game !== AGENT_GAME_TYPES.ATLAS) {
    return {
      eligible: false,
      code: 'unsupported_game',
      message: `Game '${server.game}' does not support collect-game-data`,
    };
  }

  if (server.shouldProcess !== true) {
    return {
      eligible: false,
      code: 'not_processing',
      message: `Game server '${String(server._id)}' is not set to process`,
    };
  }

  if (typeof server.clusterKey !== 'string' || server.clusterKey.length === 0) {
    return {
      eligible: false,
      code: 'missing_cluster',
      message: `Game server '${String(server._id)}' has no clusterKey`,
    };
  }

  if (server.clusterKey.includes(':')) {
    return {
      eligible: false,
      code: 'missing_cluster',
      message: `Game server '${String(server._id)}' clusterKey cannot contain ':'`,
    };
  }

  if (typeof server.atlasRedisHost !== 'string' || server.atlasRedisHost.length === 0) {
    return {
      eligible: false,
      code: 'missing_atlas_redis',
      message: `Game server '${String(server._id)}' has no atlasRedisHost`,
    };
  }

  if (typeof server.atlasRedisPort !== 'number' || server.atlasRedisPort <= 0) {
    return {
      eligible: false,
      code: 'missing_atlas_redis',
      message: `Game server '${String(server._id)}' has no atlasRedisPort`,
    };
  }

  return {
    eligible: true,
    clusterKey: server.clusterKey,
    atlasRedisHost: server.atlasRedisHost,
    atlasRedisPort: server.atlasRedisPort,
    atlasRedisPassword: server.atlasRedisPassword,
  };
}

export function isCollectGameDataEligible(
  server: AgentGameServerConfig
): server is AgentGameServerConfig & { serverDirectory: string } {
  return collectGameDataEligibility(server).eligible;
}

export function isAtlasCollectGameDataEligible(server: AgentGameServerConfig): boolean {
  return atlasCollectEligibility(server).eligible;
}

export class JobManager {
  private configuration: AgentHostConfiguration | null = null;
  private readonly activeParses = new Map<string, Set<Worker>>();
  private readonly inFlight = new Map<
    string,
    { resolve: (result: CollectGameDataJobResult) => void; reject: (err: unknown) => void }
  >();
  private readonly atlasClusters = new Map<string, AtlasClusterRuntime>();
  private readonly atlasWaiters = new Map<string, { clusterKey: string; reject: (err: unknown) => void }>();
  private readonly cancelledAtlasClusters = new Set<string>();
  private readonly cancelledAtlasJobs = new Set<string>();
  private emitCommandProgress?: (progress: AgentCommandProgress) => void;
  private readonly intervalMs: number;
  private readonly collectTimeoutMs: number;
  private leaderStore: AtlasLeaderStore | null = null;

  constructor(private readonly options: JobManagerOptions) {
    this.intervalMs = options.intervalMs && options.intervalMs > 0 ? options.intervalMs : DEFAULT_GAME_DATA_INTERVAL_MS;
    this.collectTimeoutMs =
      options.collectTimeoutMs && options.collectTimeoutMs > 0
        ? options.collectTimeoutMs
        : DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS;
  }

  public setProgressEmitter(emit: (progress: AgentCommandProgress) => void): void {
    this.emitCommandProgress = emit;
  }

  public async applyConfiguration(configuration: AgentHostConfiguration): Promise<void> {
    this.configuration = configuration;

    const eligible = configuration.servers.filter(isCollectGameDataEligible);
    const eligibleSchedulerIds = new Set(eligible.map((server) => collectGameDataSchedulerId(String(server._id))));
    const existing = await this.options.queue.getJobSchedulers();

    for (const scheduler of existing) {
      const schedulerId = scheduler.key;

      if (!schedulerId?.startsWith(`${COLLECT_GAME_DATA_JOB}:`)) {
        continue;
      }

      if (!eligibleSchedulerIds.has(schedulerId)) {
        await this.options.queue.removeJobScheduler(schedulerId);
      }
    }

    for (const server of eligible) {
      const serverId = String(server._id);

      await this.options.queue.upsertJobScheduler(
        collectGameDataSchedulerId(serverId),
        { every: this.intervalMs },
        {
          name: COLLECT_GAME_DATA_JOB,
          data: {
            job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
            serverId,
            game: server.game,
            serverDirectory: server.serverDirectory,
            trigger: 'schedule',
          },
        }
      );
    }

    await this.reconcileAtlasClusters(configuration.servers);

    console.log(`[agent] Reconciled game-data schedulers (${eligible.length} eligible of ${configuration.servers.length})`);
  }

  public async runCollectGameData(serverId: string, opts: { requestId?: string } = {}): Promise<CollectGameDataJobResult> {
    if (!this.configuration) {
      throw new AgentCommandError('no_configuration', 'Agent has no host configuration');
    }

    const server = this.configuration.servers.find((candidate) => String(candidate._id) === serverId);

    if (!server) {
      throw new AgentCommandError('unknown_server', `Unknown game server '${serverId}'`);
    }

    if (server.game === AGENT_GAME_TYPES.ATLAS) {
      return this.runAtlasCollectGameData(server, opts);
    }

    const eligibility = collectGameDataEligibility(server);

    if (eligibility.eligible === false) {
      throw new AgentCommandError(eligibility.code, eligibility.message);
    }

    const job = await this.options.queue.add(
      COLLECT_GAME_DATA_JOB,
      {
        job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
        serverId,
        game: server.game,
        serverDirectory: eligibility.serverDirectory,
        requestId: opts.requestId,
        trigger: 'on-demand',
      },
      { jobId: `${COLLECT_GAME_DATA_JOB}-${serverId}-ondemand-${randomUUID()}` }
    );

    const jobId = String(job.id);

    return new Promise<CollectGameDataJobResult>((resolve, reject) => {
      this.inFlight.set(jobId, { resolve, reject });
    });
  }

  public async cancelCollectGameData(serverId: string): Promise<void> {
    const server = this.configuration?.servers.find((candidate) => String(candidate._id) === serverId);

    if (server?.game === AGENT_GAME_TYPES.ATLAS) {
      await this.cancelAtlasCollectGameData(server);
      return;
    }

    const waiting = await this.options.queue.getJobs(['wait', 'waiting', 'delayed', 'paused', 'prioritized']);

    for (const job of waiting) {
      if (job.data?.job !== AGENT_JOB_TYPES.COLLECT_GAME_DATA || String(job.data.serverId) !== serverId) {
        continue;
      }

      const pending = job.id ? this.inFlight.get(String(job.id)) : undefined;

      await job.remove();

      if (pending) {
        pending.reject(new AgentCommandError('cancelled', `collect-game-data for '${serverId}' was cancelled`));
        this.inFlight.delete(String(job.id));
      }
    }

    const workers = this.activeParses.get(serverId);

    if (workers) {
      await Promise.all([...workers].map((worker) => worker.terminate()));
      this.activeParses.delete(serverId);
    }
  }

  public async processJob(job: Job<CollectGameDataJobData>): Promise<CollectGameDataJobResult> {
    const { serverId, requestId } = job.data;

    if (!this.configuration) {
      throw new UnrecoverableError('Agent has no host configuration');
    }

    const server = this.configuration.servers.find((candidate) => String(candidate._id) === serverId);

    if (!server) {
      throw new UnrecoverableError(`Game server '${serverId}' is not in this agent's configuration`);
    }

    const eligibility = collectGameDataEligibility(server);

    if (eligibility.eligible === false) {
      throw new UnrecoverableError(eligibility.message);
    }

    const serverDirectory = eligibility.serverDirectory;
    const game = server.game;

    this.report(requestId, { status: 'running', message: 'Collecting game data' });

    const { worker, result } = runArkParse(serverDirectory, game);

    this.trackParse(serverId, worker);

    try {
      const snapshot = await result;
      await uploadGameDataSnapshot(this.options.apiUrl, this.options.getAccessToken(), serverId, snapshot);

      const summary: CollectGameDataJobResult = {
        serverId,
        game,
        playerCount: snapshot.players.length,
        tribeCount: snapshot.tribes.length,
        collectedAt: snapshot.collectedAt,
      };

      this.inFlight.get(String(job.id))?.resolve(summary);
      return summary;
    } catch (err) {
      this.inFlight.get(String(job.id))?.reject(err);
      throw err;
    } finally {
      this.untrackParse(serverId, worker);
      this.inFlight.delete(String(job.id));
    }
  }

  public async processAtlasClusterJob(job: Job<AtlasClusterJobData>): Promise<CollectGameDataJobResult> {
    const { clusterKey, serverId, requestId } = job.data;
    const server = this.atlasServerForCluster(clusterKey);

    if (!server) {
      throw new UnrecoverableError(`Atlas cluster '${clusterKey}' is not in this agent's configuration`);
    }

    const eligibility = atlasCollectEligibility(server);

    if (eligibility.eligible === false) {
      throw new UnrecoverableError(eligibility.message);
    }

    this.report(requestId, { status: 'running', message: 'Collecting Atlas cluster data' });

    try {
      const snapshot = await collectAtlasGameData(
        {
          host: eligibility.atlasRedisHost,
          port: eligibility.atlasRedisPort,
          password: eligibility.atlasRedisPassword,
        },
        clusterKey
      );

      if (this.isAtlasCollectCancelled(clusterKey, job.id)) {
        throw new UnrecoverableError(`collect-game-data for Atlas cluster '${clusterKey}' was cancelled`);
      }

      await uploadAtlasClusterSnapshot(this.options.apiUrl, this.options.getAccessToken(), clusterKey, snapshot);

      return {
        serverId,
        game: AGENT_GAME_TYPES.ATLAS,
        playerCount: snapshot.players.length,
        tribeCount: snapshot.tribes.length,
        collectedAt: snapshot.collectedAt,
      };
    } catch (err) {
      this.report(requestId, {
        status: 'failed',
        error: { code: 'atlas_collect_failed', message: err instanceof Error ? err.message : String(err) },
      });
      throw err;
    } finally {
      this.clearAtlasCollectCancellation(clusterKey, job.id);
    }
  }

  public async close(): Promise<void> {
    for (const clusterKey of [...this.atlasClusters.keys()]) {
      await this.stopAtlasCluster(clusterKey);
    }

    if (this.leaderStore) {
      await this.leaderStore.close();
      this.leaderStore = null;
    }
  }

  private async runAtlasCollectGameData(
    server: AgentGameServerConfig,
    opts: { requestId?: string }
  ): Promise<CollectGameDataJobResult> {
    const eligibility = atlasCollectEligibility(server);

    if (eligibility.eligible === false) {
      throw new AgentCommandError(eligibility.code, eligibility.message);
    }

    const runtime = this.atlasClusters.get(eligibility.clusterKey);

    if (!runtime) {
      throw new AgentCommandError('atlas_cluster_unavailable', `Atlas cluster '${eligibility.clusterKey}' is not running`);
    }

    const job = await runtime.queue.add(
      COLLECT_GAME_DATA_JOB,
      {
        job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
        clusterKey: eligibility.clusterKey,
        serverId: String(server._id),
        game: AGENT_GAME_TYPES.ATLAS,
        requestId: opts.requestId,
        trigger: 'on-demand',
      },
      { jobId: `${COLLECT_GAME_DATA_JOB}-${eligibility.clusterKey}-ondemand-${randomUUID()}` }
    );
    const jobId = String(job.id);

    const finished = job.waitUntilFinished(runtime.events, this.collectTimeoutMs) as Promise<CollectGameDataJobResult>;
    finished.catch(() => undefined);

    try {
      return await Promise.race([
        finished,
        new Promise<CollectGameDataJobResult>((_, reject) => {
          this.atlasWaiters.set(jobId, { clusterKey: eligibility.clusterKey, reject });
        }),
      ]);
    } finally {
      this.atlasWaiters.delete(jobId);
    }
  }

  private async cancelAtlasCollectGameData(server: AgentGameServerConfig): Promise<void> {
    const eligibility = atlasCollectEligibility(server);

    if (eligibility.eligible === false) {
      return;
    }

    const runtime = this.atlasClusters.get(eligibility.clusterKey);

    if (!runtime) {
      return;
    }

    this.cancelledAtlasClusters.add(eligibility.clusterKey);
    this.rejectAtlasWaiters(eligibility.clusterKey);

    const waiting = await runtime.queue.getJobs(['wait', 'waiting', 'delayed', 'paused', 'prioritized']);

    for (const job of waiting) {
      if (job.data?.clusterKey !== eligibility.clusterKey) {
        continue;
      }

      await job.remove();
    }

    const active = await runtime.queue.getJobs(['active']);
    let sawActive = false;

    for (const job of active) {
      if (job.data?.clusterKey !== eligibility.clusterKey) {
        continue;
      }

      sawActive = true;

      if (job.id) {
        this.cancelledAtlasJobs.add(String(job.id));
      }

      try {
        await job.remove();
      } catch (err) {
        console.error(
          `[agent] Active Atlas job ${job.id} for ${eligibility.clusterKey} is still finishing after cancel:`,
          err
        );
      }
    }

    if (!sawActive) {
      this.cancelledAtlasClusters.delete(eligibility.clusterKey);
    }

    this.rejectAtlasWaiters(eligibility.clusterKey);
  }

  private async reconcileAtlasClusters(servers: AgentGameServerConfig[]): Promise<void> {
    const eligibleByCluster = new Map<string, AgentGameServerConfig>();

    for (const server of servers) {
      const eligibility = atlasCollectEligibility(server);

      if (eligibility.eligible === false) {
        continue;
      }

      if (!eligibleByCluster.has(eligibility.clusterKey)) {
        eligibleByCluster.set(eligibility.clusterKey, server);
      }
    }

    for (const clusterKey of [...this.atlasClusters.keys()]) {
      if (!eligibleByCluster.has(clusterKey)) {
        await this.stopAtlasCluster(clusterKey);
      }
    }

    for (const clusterKey of eligibleByCluster.keys()) {
      if (!this.atlasClusters.has(clusterKey)) {
        await this.startAtlasCluster(clusterKey);
      }
    }
  }

  private async startAtlasCluster(clusterKey: string): Promise<void> {
    const redis = this.requireRedis();
    const queue = (this.options.createClusterQueue ?? createAtlasClusterQueue)(redis, clusterKey);
    const events = (this.options.createClusterQueueEvents ?? createAtlasClusterQueueEvents)(redis, clusterKey);
    const runtime: AtlasClusterRuntime = {
      clusterKey,
      queue,
      events,
      worker: null,
      leader: false,
      timer: setInterval(() => {
        void this.refreshAtlasLeadership(clusterKey).catch((err) => {
          console.error(`[agent] Atlas cluster election failed for ${clusterKey}:`, err);
        });
      }, ATLAS_LEADER_REFRESH_MS),
    };

    this.atlasClusters.set(clusterKey, runtime);
    await this.refreshAtlasLeadership(clusterKey);
  }

  private async stopAtlasCluster(clusterKey: string): Promise<void> {
    const runtime = this.atlasClusters.get(clusterKey);

    if (!runtime) {
      return;
    }

    clearInterval(runtime.timer);

    if (runtime.leader) {
      await runtime.queue.removeJobScheduler(atlasClusterSchedulerId(clusterKey));
    }

    await this.relinquishAtlasLeadership(runtime);
    await runtime.events.close();
    await runtime.queue.close();
    this.atlasClusters.delete(clusterKey);
  }

  private async refreshAtlasLeadership(clusterKey: string): Promise<void> {
    const runtime = this.atlasClusters.get(clusterKey);
    const agentId = this.requireAgentId();
    const store = this.requireLeaderStore();

    if (!runtime) {
      return;
    }

    const leader = await store.tryAcquire(clusterKey, agentId, ATLAS_LEADER_TTL_MS);

    if (leader && !runtime.leader) {
      await this.becomeAtlasLeader(runtime);
      return;
    }

    if (!leader && runtime.leader) {
      await this.relinquishAtlasLeadership(runtime);
    }
  }

  private async becomeAtlasLeader(runtime: AtlasClusterRuntime): Promise<void> {
    const redis = this.requireRedis();
    const server = this.atlasServerForCluster(runtime.clusterKey);

    if (!server) {
      throw new Error(`Atlas cluster '${runtime.clusterKey}' has no eligible server`);
    }

    runtime.worker = (this.options.createClusterWorker ?? createAtlasClusterWorker)(redis, runtime.clusterKey, (job) =>
      this.processAtlasClusterJob(job)
    );
    runtime.worker.on('failed', (job, err) => {
      console.error(`[agent] Atlas cluster ${runtime.clusterKey} job ${job?.id} failed:`, err.message);
    });
    runtime.leader = true;

    await runtime.queue.upsertJobScheduler(
      atlasClusterSchedulerId(runtime.clusterKey),
      { every: this.intervalMs },
      {
        name: COLLECT_GAME_DATA_JOB,
        data: {
          job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
          clusterKey: runtime.clusterKey,
          serverId: String(server._id),
          game: AGENT_GAME_TYPES.ATLAS,
          trigger: 'schedule',
        },
      }
    );

    console.log(`[agent] Elected Atlas scraper for cluster ${runtime.clusterKey}`);
  }

  private async relinquishAtlasLeadership(runtime: AtlasClusterRuntime): Promise<void> {
    if (runtime.worker) {
      await runtime.worker.close();
      runtime.worker = null;
    }

    runtime.leader = false;

    if (this.options.agentId && this.leaderStore) {
      await this.leaderStore.release(runtime.clusterKey, this.options.agentId);
    }
  }

  /** Rejects on-demand Atlas waiters so the cancel command returns immediately. */
  private rejectAtlasWaiters(clusterKey: string): void {
    for (const [jobId, waiter] of this.atlasWaiters) {
      if (waiter.clusterKey !== clusterKey) {
        continue;
      }

      waiter.reject(
        new AgentCommandError('cancelled', `collect-game-data for Atlas cluster '${clusterKey}' was cancelled`)
      );
      this.atlasWaiters.delete(jobId);
    }
  }

  private isAtlasCollectCancelled(clusterKey: string, jobId: string | undefined): boolean {
    if (this.cancelledAtlasClusters.has(clusterKey)) {
      return true;
    }

    return typeof jobId === 'string' && this.cancelledAtlasJobs.has(jobId);
  }

  private clearAtlasCollectCancellation(clusterKey: string, jobId: string | undefined): void {
    if (jobId) {
      this.cancelledAtlasJobs.delete(String(jobId));
    }

    this.cancelledAtlasClusters.delete(clusterKey);
  }

  private atlasServerForCluster(clusterKey: string): AgentGameServerConfig | undefined {
    return this.configuration?.servers.find((server) => {
      const eligibility = atlasCollectEligibility(server);
      return eligibility.eligible === true && eligibility.clusterKey === clusterKey;
    });
  }

  private requireRedis(): ConnectionOptions {
    if (!this.options.redis) {
      throw new Error('Atlas cluster collection requires a BullMQ Redis connection');
    }

    return this.options.redis;
  }

  private requireAgentId(): string {
    if (!this.options.agentId) {
      throw new Error('Atlas cluster collection requires an agent id');
    }

    return this.options.agentId;
  }

  private requireLeaderStore(): AtlasLeaderStore {
    if (this.options.leaderStore) {
      return this.options.leaderStore;
    }

    if (!this.leaderStore) {
      this.leaderStore = createAtlasLeaderStore(this.requireRedis());
    }

    return this.leaderStore;
  }

  private report(requestId: string | undefined, update: Partial<AgentCommandProgress>): void {
    if (!requestId || !this.emitCommandProgress) {
      return;
    }

    this.emitCommandProgress({
      requestId,
      status: update.status ?? 'running',
      message: update.message,
      data: update.data,
      error: update.error,
      timestamp: new Date().toISOString(),
    });
  }

  private trackParse(serverId: string, worker: Worker): void {
    const workers = this.activeParses.get(serverId) ?? new Set<Worker>();
    workers.add(worker);
    this.activeParses.set(serverId, workers);
  }

  private untrackParse(serverId: string, worker: Worker): void {
    const workers = this.activeParses.get(serverId);

    if (!workers) {
      return;
    }

    workers.delete(worker);

    if (workers.size === 0) {
      this.activeParses.delete(serverId);
    }
  }
}
