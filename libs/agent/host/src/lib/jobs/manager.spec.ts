import { AGENT_GAME_TYPES, AGENT_JOB_TYPES, type AgentHostConfiguration } from '@supremegaming/agent/core';

import { runArkParse } from './collect-game-data/ark';
import { isCollectGameDataEligible, JobManager } from './manager';
import { COLLECT_GAME_DATA_JOB, collectGameDataSchedulerId } from './queue';

jest.mock('./collect-game-data/ark', () => ({
  runArkParse: jest.fn(),
}));

jest.mock('./upload', () => ({
  uploadGameDataSnapshot: jest.fn().mockResolvedValue(undefined),
}));

describe('isCollectGameDataEligible', () => {
  const base = {
    _id: 'gs-1',
    host: 'host-1',
    port: 7777,
    rconport: 27020,
    game: AGENT_GAME_TYPES.ARK_ASCENDED,
    shouldProcess: true,
    server_directory: '/opt/asa',
  };

  it('accepts ark-ascended and ark-evolved servers that should process and have a directory', () => {
    expect(isCollectGameDataEligible(base)).toBe(true);
    expect(isCollectGameDataEligible({ ...base, game: AGENT_GAME_TYPES.ARK_EVOLVED })).toBe(true);
  });

  it('rejects servers that are the wrong game, disabled, or missing a directory', () => {
    expect(isCollectGameDataEligible({ ...base, game: 'ark' })).toBe(false);
    expect(isCollectGameDataEligible({ ...base, shouldProcess: false })).toBe(false);
    expect(isCollectGameDataEligible({ ...base, server_directory: undefined })).toBe(false);
    expect(isCollectGameDataEligible({ ...base, server_directory: '' })).toBe(false);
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
    server_directory: '/opt/asa',
  };
  const eligibleEvolved: AgentHostConfiguration['servers'][number] = {
    _id: 'gs-evolved',
    host: 'host-1',
    port: 7779,
    rconport: 27022,
    game: AGENT_GAME_TYPES.ARK_EVOLVED,
    shouldProcess: true,
    server_directory: '/opt/ase',
  };
  const ineligible: AgentHostConfiguration['servers'][number] = {
    _id: 'gs-off',
    host: 'host-1',
    port: 7778,
    rconport: 27021,
    game: AGENT_GAME_TYPES.ARK_ASCENDED,
    shouldProcess: false,
    server_directory: '/opt/asa-off',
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
    server_directory: '/opt/asa',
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
    await expect(manager.processJob(collectJob('gs-eligible') as never)).rejects.toThrow(
      'Agent has no host configuration'
    );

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
      servers: [{ ...eligible, server_directory: '' }],
    });

    await expect(manager.processJob(collectJob('gs-eligible') as never)).rejects.toThrow(
      "Game server 'gs-eligible' has no server_directory"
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
