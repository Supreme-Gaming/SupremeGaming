import { AGENT_GAME_TYPES, AGENT_SOCKET_EVENTS, type AgentHostConfiguration } from '@supremegaming/agent/core';

import { JobManager } from '../jobs/manager';
import { applyHostConfiguration, attachConfigurationHandler } from './configuration';

describe('attachConfigurationHandler', () => {
  it('applies configuration through the job manager', async () => {
    const listeners = new Map<string, (payload: AgentHostConfiguration) => void>();
    const socket = {
      on: jest.fn((event: string, handler: (payload: AgentHostConfiguration) => void) => {
        listeners.set(event, handler);
      }),
    };
    const jobManager = {
      applyConfiguration: jest.fn().mockResolvedValue(undefined),
    };
    const configuration: AgentHostConfiguration = {
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [
        {
          _id: 'gs-1',
          host: 'host-1',
          port: 7777,
          rconport: 27020,
          rconpass: 'secret',
          game: AGENT_GAME_TYPES.ARK_ASCENDED,
          shouldProcess: true,
          server_directory: '/opt/ark',
        },
      ],
    };

    attachConfigurationHandler(socket as never, jobManager as unknown as JobManager, 'agent-1');

    const handler = listeners.get(AGENT_SOCKET_EVENTS.CONFIGURATION);
    expect(handler).toBeDefined();

    const log = jest.spyOn(console, 'log').mockImplementation();
    handler?.(configuration);
    await Promise.resolve();

    expect(jobManager.applyConfiguration).toHaveBeenCalledWith(configuration);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('host-1'));
    log.mockRestore();
  });

  it('ignores configuration addressed to another agent', async () => {
    const listeners = new Map<string, (payload: unknown) => void>();
    const socket = {
      on: jest.fn((event: string, handler: (payload: unknown) => void) => {
        listeners.set(event, handler);
      }),
    };
    const jobManager = {
      applyConfiguration: jest.fn().mockResolvedValue(undefined),
    };

    attachConfigurationHandler(socket as never, jobManager as unknown as JobManager, 'agent-1');

    const error = jest.spyOn(console, 'error').mockImplementation();
    listeners.get(AGENT_SOCKET_EVENTS.CONFIGURATION)?.({
      hostId: 'host-2',
      agentId: 'agent-2',
      servers: [],
    });
    await Promise.resolve();

    expect(jobManager.applyConfiguration).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('logs when registration has no hostId', () => {
    const listeners = new Map<string, (payload: unknown) => void>();
    const socket = {
      on: jest.fn((event: string, handler: (payload: unknown) => void) => {
        listeners.set(event, handler);
      }),
    };
    const jobManager = {
      applyConfiguration: jest.fn().mockResolvedValue(undefined),
    };

    attachConfigurationHandler(socket as never, jobManager as unknown as JobManager, 'agent-1');

    const error = jest.spyOn(console, 'error').mockImplementation();
    listeners.get('registered')?.({});

    expect(error).toHaveBeenCalledWith('[agent] Registration acknowledged without a hostId');
    expect(jobManager.applyConfiguration).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('ignores a later configuration for a different host', async () => {
    const listeners = new Map<string, (payload: unknown) => void>();
    const socket = {
      on: jest.fn((event: string, handler: (payload: unknown) => void) => {
        listeners.set(event, handler);
      }),
    };
    const jobManager = {
      applyConfiguration: jest.fn().mockResolvedValue(undefined),
    };

    attachConfigurationHandler(socket as never, jobManager as unknown as JobManager, 'agent-1');
    listeners.get('registered')?.({ hostId: 'host-1' });

    const error = jest.spyOn(console, 'error').mockImplementation();
    listeners.get(AGENT_SOCKET_EVENTS.CONFIGURATION)?.({
      hostId: 'host-2',
      agentId: 'agent-1',
      servers: [],
    });
    await Promise.resolve();

    expect(jobManager.applyConfiguration).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('clears schedulers when registration shows an earlier configuration was for another host', async () => {
    const listeners = new Map<string, (payload: unknown) => void>();
    const socket = {
      on: jest.fn((event: string, handler: (payload: unknown) => void) => {
        listeners.set(event, handler);
      }),
    };
    const jobManager = {
      applyConfiguration: jest.fn().mockResolvedValue(undefined),
    };

    attachConfigurationHandler(socket as never, jobManager as unknown as JobManager, 'agent-1');
    listeners.get(AGENT_SOCKET_EVENTS.CONFIGURATION)?.({
      hostId: 'host-2',
      agentId: 'agent-1',
      servers: [],
    });
    listeners.get('registered')?.({ hostId: 'host-1' });
    await Promise.resolve();

    expect(jobManager.applyConfiguration).toHaveBeenLastCalledWith({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [],
    });
  });

  it('clears again when the first host change fails', async () => {
    const listeners = new Map<string, (payload: unknown) => void>();
    const socket = {
      on: jest.fn((event: string, handler: (payload: unknown) => void) => {
        listeners.set(event, handler);
      }),
    };
    const jobManager = {
      applyConfiguration: jest
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('redis down'))
        .mockResolvedValueOnce(undefined),
    };

    attachConfigurationHandler(socket as never, jobManager as unknown as JobManager, 'agent-1');
    listeners.get(AGENT_SOCKET_EVENTS.CONFIGURATION)?.({
      hostId: 'host-2',
      agentId: 'agent-1',
      servers: [],
    });

    const error = jest.spyOn(console, 'error').mockImplementation();
    listeners.get('registered')?.({ hostId: 'host-1' });
    await Promise.resolve();
    await Promise.resolve();

    listeners.get('registered')?.({ hostId: 'host-1' });
    await Promise.resolve();

    expect(error).toHaveBeenCalledWith(
      '[agent] Failed to clear configuration for another host:',
      expect.any(Error)
    );
    expect(jobManager.applyConfiguration).toHaveBeenLastCalledWith({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [],
    });
    expect(jobManager.applyConfiguration).toHaveBeenCalledTimes(3);
    error.mockRestore();
  });

  it('does not clear again after the host change has been applied', async () => {
    const listeners = new Map<string, (payload: unknown) => void>();
    const socket = {
      on: jest.fn((event: string, handler: (payload: unknown) => void) => {
        listeners.set(event, handler);
      }),
    };
    const jobManager = {
      applyConfiguration: jest.fn().mockResolvedValue(undefined),
    };

    attachConfigurationHandler(socket as never, jobManager as unknown as JobManager, 'agent-1');
    listeners.get(AGENT_SOCKET_EVENTS.CONFIGURATION)?.({
      hostId: 'host-2',
      agentId: 'agent-1',
      servers: [],
    });
    listeners.get('registered')?.({ hostId: 'host-1' });
    await Promise.resolve();
    await Promise.resolve();

    listeners.get('registered')?.({ hostId: 'host-1' });

    expect(jobManager.applyConfiguration).toHaveBeenCalledTimes(2);
  });
});

describe('applyHostConfiguration', () => {
  it('reconciles schedulers via the job manager', async () => {
    const jobManager = {
      applyConfiguration: jest.fn().mockResolvedValue(undefined),
    };
    const log = jest.spyOn(console, 'log').mockImplementation();

    await expect(
      applyHostConfiguration(
        { hostId: 'host-1', agentId: 'agent-1', servers: [] },
        jobManager as unknown as JobManager
      )
    ).resolves.toBeUndefined();
    expect(jobManager.applyConfiguration).toHaveBeenCalledWith({
      hostId: 'host-1',
      agentId: 'agent-1',
      servers: [],
    });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('0 game server(s)'));

    log.mockRestore();
  });
});
