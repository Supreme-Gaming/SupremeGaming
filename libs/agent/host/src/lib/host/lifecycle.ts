export interface HostAgentLifecycleDeps<THeartbeat, TWorker> {
  startHeartbeat: () => Promise<THeartbeat>;
  stopHeartbeat: (heartbeat: THeartbeat) => Promise<void>;
  startJobsWorker: () => TWorker;
  stopJobsWorker: (worker: TWorker) => Promise<void>;
  closeJobManager: () => Promise<void>;
}

/**
 * Serializes host-agent heartbeat and jobs-worker start/stop across Socket.IO reconnects.
 * A generation bump on registration makes a stale disconnect skip newer resources.
 */
export class HostAgentLifecycle<THeartbeat, TWorker> {
  private generation = 0;
  private mutex: Promise<void> = Promise.resolve();
  private heartbeat: THeartbeat | null = null;
  private jobsWorker: TWorker | null = null;

  constructor(private readonly deps: HostAgentLifecycleDeps<THeartbeat, TWorker>) {}

  public getHeartbeat(): THeartbeat | null {
    return this.heartbeat;
  }

  public getJobsWorker(): TWorker | null {
    return this.jobsWorker;
  }

  /** Starts heartbeat and the jobs worker for a new Socket.IO registration. */
  public async onRegistered(): Promise<void> {
    const generation = ++this.generation;

    await this.withMutex(async () => {
      if (generation !== this.generation) {
        return;
      }

      const previousHeartbeat = this.heartbeat;
      const previousWorker = this.jobsWorker;
      this.heartbeat = null;
      this.jobsWorker = null;

      if (previousHeartbeat) {
        await this.deps.stopHeartbeat(previousHeartbeat);
      }

      if (generation !== this.generation) {
        return;
      }

      this.heartbeat = await this.deps.startHeartbeat();

      if (generation !== this.generation) {
        return;
      }

      if (previousWorker) {
        await this.deps.stopJobsWorker(previousWorker);
      }

      if (generation !== this.generation) {
        return;
      }

      this.jobsWorker = this.deps.startJobsWorker();
    });
  }

  /** Stops the captured worker and heartbeat unless a newer registration already started. */
  public async onDisconnect(): Promise<void> {
    const generation = this.generation;
    let heartbeat: THeartbeat | null = null;
    let jobsWorker: TWorker | null = null;

    await this.withMutex(async () => {
      if (generation !== this.generation) {
        return;
      }

      heartbeat = this.heartbeat;
      jobsWorker = this.jobsWorker;
      this.heartbeat = null;
      this.jobsWorker = null;
    });

    if (heartbeat) {
      await this.deps.stopHeartbeat(heartbeat);
    }

    if (jobsWorker) {
      await this.deps.stopJobsWorker(jobsWorker);
      console.log('[agent] Game-data jobs worker stopped');
    }

    await this.withMutex(async () => {
      if (generation !== this.generation) {
        return;
      }

      await this.deps.closeJobManager();
    });
  }

  private async withMutex(fn: () => Promise<void>): Promise<void> {
    let release: () => void = () => undefined;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const previous = this.mutex;
    this.mutex = previous.then(() => next);

    await previous;

    try {
      await fn();
    } finally {
      release();
    }
  }
}
