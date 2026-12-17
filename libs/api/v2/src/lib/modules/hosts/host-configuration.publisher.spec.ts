import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { Types } from 'mongoose';

import { AGENT_SOCKET_EVENTS } from '@supremegaming/agent/core';

import { AgentSocketBridge } from './agent-socket.bridge';
import { HostConfigurationPublisher } from './host-configuration.publisher';
import { HostsService } from './hosts.service';

describe('HostConfigurationPublisher', () => {
  const hostId = new Types.ObjectId('507f191e810c19729de860ea');
  const servers = [{ _id: 'gs-1', game: 'ark-ascended' }];
  const configuration = {
    hostId: String(hostId),
    agentId: 'agent-1',
    servers,
  };

  const hostsService = {
    getHostById: jest.fn(),
    getHostByAgentId: jest.fn(),
  };
  const socketBridge = {
    emitToAgent: jest.fn(),
  };
  const gsModel = {
    find: jest.fn(),
  };

  let publisher: HostConfigurationPublisher;

  beforeEach(() => {
    jest.resetAllMocks();
    gsModel.find.mockReturnValue({
      lean: () => ({
        exec: jest.fn().mockResolvedValue(servers),
      }),
    });
    publisher = new HostConfigurationPublisher(
      hostsService as unknown as HostsService,
      socketBridge as unknown as AgentSocketBridge,
      gsModel as never
    );
  });

  describe('publishToClient', () => {
    it('emits configuration when the agent has a host', async () => {
      hostsService.getHostByAgentId.mockResolvedValue({ _id: hostId, key: 'agent-1' });
      const client = { emit: jest.fn() };

      await publisher.publishToClient(client, 'agent-1');

      expect(gsModel.find).toHaveBeenCalledWith({ host: hostId });
      expect(client.emit).toHaveBeenCalledWith(AGENT_SOCKET_EVENTS.CONFIGURATION, configuration);
    });

    it('does not emit another agent host when key belongs to someone else', async () => {
      hostsService.getHostById.mockResolvedValue({ _id: hostId, key: 'agent-b', agentId: 'agent-1' });
      const debug = jest.spyOn(Logger.prototype, 'debug').mockImplementation();
      const client = { emit: jest.fn() };

      await publisher.publishToClient(client, 'agent-1', hostId);

      expect(gsModel.find).not.toHaveBeenCalled();
      expect(client.emit).not.toHaveBeenCalled();
      expect(debug).toHaveBeenCalledWith(
        `Host ${String(hostId)} is connected as agent-b, not agent agent-1; skipping configuration`
      );
      debug.mockRestore();
    });

    it('does not emit when there is no host record', async () => {
      hostsService.getHostByAgentId.mockResolvedValue(null);
      const debug = jest.spyOn(Logger.prototype, 'debug').mockImplementation();
      const client = { emit: jest.fn() };

      await publisher.publishToClient(client, 'agent-1');

      expect(gsModel.find).not.toHaveBeenCalled();
      expect(client.emit).not.toHaveBeenCalled();
      expect(debug).toHaveBeenCalledWith('No host record for agent agent-1; skipping configuration');
      debug.mockRestore();
    });
  });

  describe('publishForHost', () => {
    it('emits configuration to the room the agent joined, not a stale agentId', async () => {
      hostsService.getHostById.mockResolvedValue({ _id: hostId, agentId: 'agent-b', key: 'agent-1' });

      await publisher.publishForHost(hostId);

      expect(socketBridge.emitToAgent).toHaveBeenCalledTimes(1);
      expect(socketBridge.emitToAgent).toHaveBeenCalledWith(
        'agent-1',
        AGENT_SOCKET_EVENTS.CONFIGURATION,
        configuration
      );
    });

    it('falls back to agentId when key is missing', async () => {
      hostsService.getHostById.mockResolvedValue({ _id: hostId, agentId: 'agent-1' });

      await publisher.publishForHost(hostId);

      expect(socketBridge.emitToAgent).toHaveBeenCalledWith(
        'agent-1',
        AGENT_SOCKET_EVENTS.CONFIGURATION,
        configuration
      );
    });

    it('does not throw when the socket server is not ready', async () => {
      hostsService.getHostById.mockResolvedValue({ _id: hostId, agentId: 'agent-1' });
      socketBridge.emitToAgent.mockImplementation(() => {
        throw new ServiceUnavailableException('Agent socket server is not ready');
      });

      await expect(publisher.publishForHost(hostId)).resolves.toBeUndefined();
    });
  });
});
