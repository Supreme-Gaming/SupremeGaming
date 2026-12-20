import { HostAgentLifecycle } from './lifecycle';

interface FakeHeartbeat {
  id: string;
}

interface FakeWorker {
  id: string;
  close: jest.Mock<Promise<void>, []>;
}

describe('HostAgentLifecycle', () => {
  function createWorker(id: string, closeImpl?: () => Promise<void>): FakeWorker {
    return {
      id,
      close: jest.fn(closeImpl ?? (async () => undefined)),
    };
  }

  it('does not close JobManager or clear a newer worker when a stale disconnect finishes', async () => {
    let releaseClose: () => void = () => undefined;
    const firstWorker = createWorker(
      'worker-1',
      () =>
        new Promise<void>((resolve) => {
          releaseClose = resolve;
        })
    );
    const secondWorker = createWorker('worker-2');
    const workers = [firstWorker, secondWorker];
    const closeJobManager = jest.fn().mockResolvedValue(undefined);
    const stopHeartbeat = jest.fn().mockResolvedValue(undefined);
    let heartbeatCount = 0;

    const lifecycle = new HostAgentLifecycle<FakeHeartbeat, FakeWorker>({
      startHeartbeat: async () => ({ id: `heartbeat-${++heartbeatCount}` }),
      stopHeartbeat,
      startJobsWorker: () => workers.shift() as FakeWorker,
      stopJobsWorker: (worker) => worker.close(),
      closeJobManager,
    });

    await lifecycle.onRegistered();
    expect(lifecycle.getJobsWorker()).toBe(firstWorker);

    const staleDisconnect = lifecycle.onDisconnect();
    await Promise.resolve();

    await lifecycle.onRegistered();
    expect(lifecycle.getJobsWorker()).toBe(secondWorker);

    releaseClose();
    await staleDisconnect;

    expect(closeJobManager).not.toHaveBeenCalled();
    expect(lifecycle.getJobsWorker()).toBe(secondWorker);
    expect(secondWorker.close).not.toHaveBeenCalled();
  });

  it('does not close JobManager while registration is still starting the heartbeat', async () => {
    let releaseHeartbeat: (heartbeat: FakeHeartbeat) => void = () => undefined;
    let heartbeatStarted: () => void = () => undefined;
    const heartbeatReady = new Promise<void>((resolve) => {
      heartbeatStarted = resolve;
    });
    const worker = createWorker('worker-1');
    const closeJobManager = jest.fn().mockResolvedValue(undefined);
    const stopHeartbeat = jest.fn().mockResolvedValue(undefined);

    const lifecycle = new HostAgentLifecycle<FakeHeartbeat, FakeWorker>({
      startHeartbeat: () => {
        heartbeatStarted();
        return new Promise<FakeHeartbeat>((resolve) => {
          releaseHeartbeat = resolve;
        });
      },
      stopHeartbeat,
      startJobsWorker: () => worker,
      stopJobsWorker: (current) => current.close(),
      closeJobManager,
    });

    const registered = lifecycle.onRegistered();
    await heartbeatReady;

    const disconnected = lifecycle.onDisconnect();
    await Promise.resolve();
    await Promise.resolve();

    expect(closeJobManager).not.toHaveBeenCalled();

    releaseHeartbeat({ id: 'heartbeat-1' });
    await registered;
    await disconnected;

    expect(closeJobManager).toHaveBeenCalledTimes(1);
    expect(worker.close).toHaveBeenCalledTimes(1);
    expect(lifecycle.getJobsWorker()).toBeNull();
    expect(lifecycle.getHeartbeat()).toBeNull();
  });

  it('closes the worker and JobManager when disconnect has no later registration', async () => {
    const worker = createWorker('worker-1');
    const closeJobManager = jest.fn().mockResolvedValue(undefined);
    const stopHeartbeat = jest.fn().mockResolvedValue(undefined);

    const lifecycle = new HostAgentLifecycle<FakeHeartbeat, FakeWorker>({
      startHeartbeat: async () => ({ id: 'heartbeat-1' }),
      stopHeartbeat,
      startJobsWorker: () => worker,
      stopJobsWorker: (current) => current.close(),
      closeJobManager,
    });

    await lifecycle.onRegistered();
    await lifecycle.onDisconnect();

    expect(worker.close).toHaveBeenCalledTimes(1);
    expect(stopHeartbeat).toHaveBeenCalledTimes(1);
    expect(closeJobManager).toHaveBeenCalledTimes(1);
    expect(lifecycle.getJobsWorker()).toBeNull();
    expect(lifecycle.getHeartbeat()).toBeNull();
  });
});
