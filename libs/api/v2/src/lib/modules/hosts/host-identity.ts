export interface HostAgentIdentity {
  key?: string | null;
  agentId?: string | null;
}

/**
 * The socket room is `agent:${key}`.
 * Registration stores the authenticated agent id as `key`.
 * `agentId` is the same value once the host has registered; a stale `agentId`
 * must not redirect this host's configuration to another agent.
 */
export function connectedAgentId(host: HostAgentIdentity | null | undefined): string | undefined {
  if (!host) {
    return undefined;
  }

  if (host.key) {
    return host.key;
  }

  return host.agentId || undefined;
}

export function hostAcceptsAgent(host: HostAgentIdentity | null | undefined, agentId: string): boolean {
  if (!agentId) {
    return false;
  }

  return connectedAgentId(host) === agentId;
}
