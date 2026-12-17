import { Socket } from 'socket.io-client';

import { AGENT_SOCKET_EVENTS, type AgentHostConfiguration } from '@supremegaming/agent/core';

import { JobManager } from '../jobs/manager';

export function configurationBelongsToAgent(
  configuration: AgentHostConfiguration,
  agentId: string,
  registeredHostId?: string
): boolean {
  if (configuration.agentId !== agentId) {
    return false;
  }

  if (registeredHostId && configuration.hostId !== registeredHostId) {
    return false;
  }

  return true;
}

export function attachConfigurationHandler(socket: Socket, jobManager: JobManager, agentId: string): void {
  let registeredHostId: string | undefined;
  let appliedHostId: string | undefined;

  socket.on('registered', (data: { hostId?: string }) => {
    const hostId = data?.hostId;

    if (!hostId) {
      console.error('[agent] Registration acknowledged without a hostId');
      return;
    }

    registeredHostId = hostId;

    if (!appliedHostId || appliedHostId === hostId) {
      return;
    }

    void jobManager
      .applyConfiguration({ hostId, agentId, servers: [] })
      .then(() => {
        appliedHostId = hostId;
      })
      .catch((err) => {
        console.error('[agent] Failed to clear configuration for another host:', err);
      });
  });

  socket.on(AGENT_SOCKET_EVENTS.CONFIGURATION, (configuration: AgentHostConfiguration) => {
    if (!configurationBelongsToAgent(configuration, agentId, registeredHostId)) {
      console.error(
        `[agent] Ignoring configuration for agent ${configuration.agentId} host ${configuration.hostId}; this agent is ${agentId}`
      );
      return;
    }

    appliedHostId = configuration.hostId;
    void applyHostConfiguration(configuration, jobManager).catch((err) => {
      console.error('[agent] Failed to apply host configuration:', err);
    });
  });
}

export async function applyHostConfiguration(
  configuration: AgentHostConfiguration,
  jobManager: JobManager
): Promise<void> {
  console.log(
    `[agent] Received configuration for host ${configuration.hostId} (${configuration.servers.length} game server(s))`
  );

  await jobManager.applyConfiguration(configuration);
}
