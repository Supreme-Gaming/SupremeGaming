import { collectAtlasGameData } from '@supremegaming/agent/atlas';
import { AGENT_GAME_TYPES, AGENT_JOB_TYPES, type AgentHostConfiguration } from '@supremegaming/agent/core';

import { runArkParse } from './collect-game-data/ark';
import { isAtlasCollectGameDataEligible, isCollectGameDataEligible, JobManager } from './manager';
import { atlasClusterSchedulerId, COLLECT_GAME_DATA_JOB, collectGameDataSchedulerId } from './queue';
import { uploadAtlasClusterSnapshot } from './upload';

jest.mock('./collect-game-data/ark', () => ({
  runArkParse: jest.fn(),
}));

jest.mock('@supremegaming/agent/atlas', () => ({
  collectAtlasGameData: jest.fn(),
}));

jest.mock('./upload', () => ({
  uploadGameDataSnapshot: jest.fn().mockResolvedValue(undefined),
  uploadAtlasClusterSnapshot: jest.fn().mockResolvedValue(undefined),
}));

describe('isCollectGameDataEligible', () => {
  const base = {
    _id: 'gs-1',
    host: 'host-1',
    port: 7777,
    rconport: 27020,
    game: AGENT_GAME_TYPES.ARK_ASCENDED,
    shouldProcess: true,
    serverDirectory: '/opt/asa',
  };

  it('accepts ark-ascended and ark-evolved servers that should process and have a directory', () => {
    expect(isCollectGameDataEligible(base)).toBe(true);
    expect(isCollectGameDataEligible({ ...base, game: AGENT_GAME_TYPES.ARK_EVOLVED })).toBe(true);
  });

  it('rejects servers that are the wrong game, disabled, or missing a directory', () => {
    expect(isCollectGameDataEligible({ ...base, game: 'ark' })).toBe(false);
    expect(isCollectGameDataEligible({ ...base, game: AGENT_GAME_TYPES.ATLAS })).toBe(false);
    expect(isCollectGameDataEligible({ ...base, shouldProcess: false })).toBe(false);
    expect(isCollectGameDataEligible({ ...base, serverDirectory: undefined })).toBe(false);
    expect(isCollectGameDataEligible({ ...base, serverDirectory: '' })).toBe(false);
  });
});

describe('JobManager.applyConfiguration', () => {
  const eligible: AgentHostConfiguration['servers'][number] = {
    _id: 'gs-eligible',
    host: 'host-1',
    port: 7777,
    rconport: 27020,
    game: AGENT_GAME_TYPES.ARK_ASCENDED,
    shouldProcess: true,
    serverDirectory: '/opt/asa',
  };
  const eligibleEvolved: AgentHostConfiguration['servers'][number] = {
    _id: 'gs-evolved',
    host: 'host-1',
    port: 7779,
    rconport: 27022,
    game: AGENT_GAME_TYPES.ARK_EVOLVED,
    shouldProcess: true,
    serverDirectory: '/opt/ase',
  };
  const ineligible: AgentHostConfiguration['servers'][number] = {
    _id: 'gs-off',
    host: 'host-1',
    port: 7778,
    rconport: 27021,
    game: AGENT_GAME_TYPES.ARK_ASCENDED,
    shouldProcess: false,
    serverDirectory: '/opt/asa-off',
  };

  const queue = {
    getJobSchedulers: jest.fn(),
    removeJobScheduler: jest.fn(),
    upsertJobScheduler: jest.fn(),
  };

  let manager: JobManager;

  beforeEach(() => {
    jest.resetAllMocks();
    queue.getJobSchedulers.mockResolvedValue([]);
    manager = new JobManager({
      queue: queue as never,
      apiUrl: 'http://localhost:3333/api',
      getAccessToken: () => 'token',
      intervalMs: 60_000,
    });
    jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    (console.log as jest.Mock).mockRestore?.();
  });

  it('upserts a scheduler for each eligible server', async () => {
    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [eligible, eligibleEvolved, ineligible],
    });

    expect(queue.upsertJobScheduler).toHaveBeenCalledTimes(2);
    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      collectGameDataSchedulerId('gs-eligible'),
      { every: 60_000 },
      {
        name: COLLECT_GAME_DATA_JOB,
        data: {
          job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
          serverId: 'gs-eligible',
          game: AGENT_GAME_TYPES.ARK_ASCENDED,
          serverDirectory: '/opt/asa',
          trigger: 'schedule',
        },
      }
    );
    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      collectGameDataSchedulerId('gs-evolved'),
      { every: 60_000 },
      {
        name: COLLECT_GAME_DATA_JOB,
        data: {
          job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
          serverId: 'gs-evolved',
          game: AGENT_GAME_TYPES.ARK_EVOLVED,
          serverDirectory: '/opt/ase',
          trigger: 'schedule',
        },
      }
    );
    expect(queue.removeJobScheduler).not.toHaveBeenCalled();
  });

  it('removes schedulers for ineligible or removed servers', async () => {
    queue.getJobSchedulers.mockResolvedValue([
      { key: collectGameDataSchedulerId('gs-eligible') },
      { key: collectGameDataSchedulerId('gs-removed') },
      { key: collectGameDataSchedulerId('gs-off') },
    ]);

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [{ ...eligible, shouldProcess: false }, ineligible],
    });

    expect(queue.upsertJobScheduler).not.toHaveBeenCalled();
    expect(queue.removeJobScheduler).toHaveBeenCalledWith(collectGameDataSchedulerId('gs-eligible'));
    expect(queue.removeJobScheduler).toHaveBeenCalledWith(collectGameDataSchedulerId('gs-removed'));
    expect(queue.removeJobScheduler).toHaveBeenCalledWith(collectGameDataSchedulerId('gs-off'));
  });
});

describe('JobManager.processJob', () => {
  const queue = {
    getJobSchedulers: jest.fn().mockResolvedValue([]),
    removeJobScheduler: jest.fn(),
    upsertJobScheduler: jest.fn(),
    add: jest.fn().mockResolvedValue({ id: 'job-ondemand' }),
  };

  const eligible: AgentHostConfiguration['servers'][number] = {
    _id: 'gs-eligible',
    host: 'host-1',
    port: 7777,
    rconport: 27020,
    game: AGENT_GAME_TYPES.ARK_ASCENDED,
    shouldProcess: true,
    serverDirectory: '/opt/asa',
  };

  let manager: JobManager;

  beforeEach(() => {
    jest.clearAllMocks();
    queue.getJobSchedulers.mockResolvedValue([]);
    manager = new JobManager({
      queue: queue as never,
      apiUrl: 'http://localhost:3333/api',
      getAccessToken: () => 'token',
      intervalMs: 60_000,
    });
    jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    (console.log as jest.Mock).mockRestore?.();
  });

  it('parses the directory from this agent configuration', async () => {
    (runArkParse as jest.Mock).mockReturnValue({
      worker: {},
      result: Promise.resolve({
        game: AGENT_GAME_TYPES.ARK_ASCENDED,
        collectedAt: '2026-01-01T00:00:00.000Z',
        players: [],
        tribes: [],
      }),
    });

    await manager.applyConfiguration({ hostId: 'host-1', agentId: 'agent-1', servers: [eligible] });

    await manager.processJob({
      id: 'job-1',
      data: {
        job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
        serverId: 'gs-eligible',
        game: AGENT_GAME_TYPES.ARK_EVOLVED,
        serverDirectory: 'D:\\the-other-machine\\SavedArks',
        trigger: 'schedule',
      },
    } as never);

    expect(runArkParse).toHaveBeenCalledWith('/opt/asa', AGENT_GAME_TYPES.ARK_ASCENDED);
  });

  it('does not run a server from another agent configuration', async () => {
    await manager.applyConfiguration({ hostId: 'host-1', agentId: 'agent-1', servers: [eligible] });

    await expect(manager.processJob(collectJob('gs-other-machine') as never)).rejects.toThrow(
      "Game server 'gs-other-machine' is not in this agent's configuration"
    );

    expect(runArkParse).not.toHaveBeenCalled();
  });

  it('fails when the agent has no configuration', async () => {
    await expect(manager.processJob(collectJob('gs-eligible') as never)).rejects.toThrow('Agent has no host configuration');

    expect(runArkParse).not.toHaveBeenCalled();
  });

  it('fails when the server is not set to process', async () => {
    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [{ ...eligible, shouldProcess: false }],
    });

    await expect(manager.processJob(collectJob('gs-eligible') as never)).rejects.toThrow(
      "Game server 'gs-eligible' is not set to process"
    );

    expect(runArkParse).not.toHaveBeenCalled();
  });

  it('fails when the game is not collected', async () => {
    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [{ ...eligible, game: 'ark' }],
    });

    await expect(manager.processJob(collectJob('gs-eligible') as never)).rejects.toThrow(
      "Game 'ark' does not support collect-game-data"
    );

    expect(runArkParse).not.toHaveBeenCalled();
  });

  it('fails when the server has no directory', async () => {
    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [{ ...eligible, serverDirectory: '' }],
    });

    await expect(manager.processJob(collectJob('gs-eligible') as never)).rejects.toThrow(
      "Game server 'gs-eligible' has no serverDirectory"
    );

    expect(runArkParse).not.toHaveBeenCalled();
  });

  it('does not enqueue a server that is not set to process', async () => {
    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [{ ...eligible, shouldProcess: false }],
    });

    await expect(manager.runCollectGameData('gs-eligible')).rejects.toMatchObject({
      code: 'not_processing',
      message: "Game server 'gs-eligible' is not set to process",
    });
    expect(queue.add).not.toHaveBeenCalled();
  });
});

describe('JobManager Atlas clusters', () => {
  const atlasServer: AgentHostConfiguration['servers'][number] = {
    _id: 'gs-atlas',
    host: 'host-1',
    port: 57500,
    rconport: 57501,
    game: AGENT_GAME_TYPES.ATLAS,
    shouldProcess: true,
    clusterKey: 'supreme-atlas',
    atlasRedisHost: 'atlas-redis',
    atlasRedisPort: 6379,
    mapName: 'A1',
  };

  const queue = {
    getJobSchedulers: jest.fn().mockResolvedValue([]),
    removeJobScheduler: jest.fn(),
    upsertJobScheduler: jest.fn(),
    add: jest.fn(),
  };

  const leaderStore = {
    tryAcquire: jest.fn(),
    refresh: jest.fn(),
    release: jest.fn().mockResolvedValue(undefined),
    close: jest.fn().mockResolvedValue(undefined),
  };

  const clusterQueue = {
    add: jest.fn(),
    close: jest.fn().mockResolvedValue(undefined),
    getJobs: jest.fn().mockResolvedValue([]),
    upsertJobScheduler: jest.fn().mockResolvedValue(undefined),
    removeJobScheduler: jest.fn().mockResolvedValue(undefined),
  };

  const createClusterWorker = jest.fn(() => ({
    close: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
  }));

  let manager: JobManager;

  beforeEach(() => {
    jest.clearAllMocks();
    createClusterWorker.mockImplementation(() => ({
      close: jest.fn().mockResolvedValue(undefined),
      on: jest.fn(),
    }));
    queue.getJobSchedulers.mockResolvedValue([]);
    leaderStore.tryAcquire.mockResolvedValue(true);
    manager = new JobManager({
      queue: queue as never,
      apiUrl: 'http://localhost:3333/api',
      getAccessToken: () => 'token',
      intervalMs: 60_000,
      agentId: 'agent-1',
      redis: { host: 'localhost', port: 6379 },
      leaderStore,
      createClusterQueue: () => clusterQueue as never,
      createClusterQueueEvents: () => ({ close: jest.fn().mockResolvedValue(undefined) } as never),
      createClusterWorker: createClusterWorker as never,
    });
    jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(async () => {
    await manager.close();
    (console.log as jest.Mock).mockRestore?.();
  });

  it('does not treat Atlas servers as local disk scrape targets', () => {
    expect(isCollectGameDataEligible(atlasServer)).toBe(false);
    expect(isAtlasCollectGameDataEligible(atlasServer)).toBe(true);
    expect(isAtlasCollectGameDataEligible({ ...atlasServer, clusterKey: undefined })).toBe(false);
    expect(isAtlasCollectGameDataEligible({ ...atlasServer, clusterKey: 'sea:1' })).toBe(false);
  });

  it('does not upsert a local collect scheduler for an Atlas grid server', async () => {
    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    expect(queue.upsertJobScheduler).not.toHaveBeenCalled();
    expect(leaderStore.tryAcquire).toHaveBeenCalledWith('supreme-atlas', 'agent-1', 15_000);
    expect(clusterQueue.upsertJobScheduler).toHaveBeenCalled();
  });

  it('does not start a cluster worker when this agent is not the leader', async () => {
    leaderStore.tryAcquire.mockResolvedValue(false);

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    expect(createClusterWorker).not.toHaveBeenCalled();
    expect(clusterQueue.upsertJobScheduler).not.toHaveBeenCalled();
  });

  it('collects and uploads when processing an Atlas cluster job', async () => {
    (collectAtlasGameData as jest.Mock).mockResolvedValue({
      game: AGENT_GAME_TYPES.ATLAS,
      clusterKey: 'supreme-atlas',
      collectedAt: '2026-08-23T07:00:00.000Z',
      players: [{ playerId: 1001 }],
      tribes: [{ tribeId: 9 }],
    });

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    await expect(
      manager.processAtlasClusterJob({
        data: {
          job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
          clusterKey: 'supreme-atlas',
          serverId: 'gs-atlas',
          game: AGENT_GAME_TYPES.ATLAS,
          trigger: 'schedule',
        },
      } as never)
    ).resolves.toMatchObject({
      serverId: 'gs-atlas',
      game: AGENT_GAME_TYPES.ATLAS,
      playerCount: 1,
      tribeCount: 1,
    });

    expect(collectAtlasGameData).toHaveBeenCalledWith(
      { host: 'atlas-redis', port: 6379, password: undefined },
      'supreme-atlas'
    );
    expect(uploadAtlasClusterSnapshot).toHaveBeenCalled();
  });

  it('rejects an on-demand Atlas collect when it is cancelled', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    clusterQueue.add.mockResolvedValue({
      id: 'atlas-ondemand',
      waitUntilFinished: jest.fn(() => new Promise(() => undefined)),
    });
    clusterQueue.getJobs.mockResolvedValue([{ id: 'atlas-ondemand', data: { clusterKey: 'supreme-atlas' }, remove }]);

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    const pending = manager.runCollectGameData('gs-atlas');
    await manager.cancelCollectGameData('gs-atlas');

    await expect(pending).rejects.toMatchObject({
      code: 'cancelled',
    });
    expect(remove).toHaveBeenCalled();
  });

  it('attaches a catch to waitUntilFinished so a later job removal is handled', async () => {
    const finished = new Promise(() => undefined);
    const catchSpy = jest.fn(finished.catch.bind(finished));
    finished.catch = catchSpy as typeof finished.catch;

    const remove = jest.fn().mockResolvedValue(undefined);
    clusterQueue.add.mockResolvedValue({
      id: 'atlas-ondemand',
      waitUntilFinished: jest.fn(() => finished),
    });
    clusterQueue.getJobs.mockResolvedValue([{ id: 'atlas-ondemand', data: { clusterKey: 'supreme-atlas' }, remove }]);

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    const pending = manager.runCollectGameData('gs-atlas');
    await Promise.resolve();
    await Promise.resolve();

    expect(catchSpy).toHaveBeenCalled();

    await manager.cancelCollectGameData('gs-atlas');
    await expect(pending).rejects.toMatchObject({ code: 'cancelled' });
  });

  it('does not upload after cancel of an active Atlas collect', async () => {
    let resolveCollect: (snapshot: unknown) => void = () => undefined;
    (collectAtlasGameData as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        resolveCollect = resolve;
      })
    );

    const remove = jest.fn().mockResolvedValue(undefined);
    clusterQueue.getJobs.mockImplementation(async (states: string[]) => {
      if (states.includes('active')) {
        return [{ id: 'atlas-active', data: { clusterKey: 'supreme-atlas' }, remove }];
      }

      return [];
    });

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    const processing = manager.processAtlasClusterJob({
      id: 'atlas-active',
      data: {
        job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
        clusterKey: 'supreme-atlas',
        serverId: 'gs-atlas',
        game: AGENT_GAME_TYPES.ATLAS,
        trigger: 'on-demand',
      },
    } as never);

    await manager.cancelCollectGameData('gs-atlas');

    resolveCollect({
      game: AGENT_GAME_TYPES.ATLAS,
      clusterKey: 'supreme-atlas',
      collectedAt: '2026-08-23T07:00:00.000Z',
      players: [{ playerId: 1001 }],
      tribes: [{ tribeId: 9 }],
    });

    await expect(processing).rejects.toThrow(/cancelled/i);
    expect(uploadAtlasClusterSnapshot).not.toHaveBeenCalled();
  });

  it('waits for an on-demand Atlas collect with the dedicated collect timeout', async () => {
    const waitUntilFinished = jest.fn(() => new Promise(() => undefined));
    clusterQueue.add.mockResolvedValue({
      id: 'atlas-ondemand',
      waitUntilFinished,
    });

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    const pending = manager.runCollectGameData('gs-atlas');
    await Promise.resolve();
    await Promise.resolve();

    expect(waitUntilFinished).toHaveBeenCalledWith(expect.anything(), 900_000);

    clusterQueue.getJobs.mockResolvedValue([]);
    await manager.cancelCollectGameData('gs-atlas');
    await expect(pending).rejects.toMatchObject({ code: 'cancelled' });
  });

  it('logs Atlas cluster worker failures with cluster key, job id, and error message', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation();
    const worker = {
      close: jest.fn().mockResolvedValue(undefined),
      on: jest.fn(),
    };
    createClusterWorker.mockReturnValue(worker);

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    expect(worker.on).toHaveBeenCalledWith('failed', expect.any(Function));

    const failedHandler = worker.on.mock.calls.find((call) => call[0] === 'failed')?.[1] as (
      job: { id: string } | undefined,
      err: Error
    ) => void;
    failedHandler({ id: 'atlas-job-9' }, new Error('redis walk failed'));

    expect(error).toHaveBeenCalledWith(
      '[agent] Atlas cluster supreme-atlas job atlas-job-9 failed:',
      'redis walk failed'
    );
    error.mockRestore();
  });

  it('removes the cluster scheduler when the last Atlas server leaves this host', async () => {
    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [atlasServer],
    });

    await manager.applyConfiguration({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [],
    });

    expect(clusterQueue.removeJobScheduler).toHaveBeenCalledWith(atlasClusterSchedulerId('supreme-atlas'));
  });

  it('skips a colon cluster key without failing configuration apply', async () => {
    await expect(
      manager.applyConfiguration({
        hostId: 'host-1',
        agentId: 'agent-1',
        servers: [{ ...atlasServer, clusterKey: 'sea:1' }],
      })
    ).resolves.toBeUndefined();

    expect(leaderStore.tryAcquire).not.toHaveBeenCalled();
  });
});

function collectJob(serverId: string) {
  return {
    id: `job-${serverId}`,
    data: {
      job: AGENT_JOB_TYPES.COLLECT_GAME_DATA,
      serverId,
      game: AGENT_GAME_TYPES.ARK_EVOLVED,
      serverDirectory: 'D:\\ignored',
      trigger: 'schedule' as const,
    },
  };
}
