import { connectedAgentId, hostAcceptsAgent } from './host-identity';

describe('host identity', () => {
  it('uses key as the connected agent when a stale agentId names someone else', () => {
    const host = { key: 'agent-a', agentId: 'agent-b' };

    expect(connectedAgentId(host)).toBe('agent-a');
    expect(hostAcceptsAgent(host, 'agent-a')).toBe(true);
    expect(hostAcceptsAgent(host, 'agent-b')).toBe(false);
  });

  it('falls back to agentId when key is missing', () => {
    const host = { agentId: 'agent-a' };

    expect(connectedAgentId(host)).toBe('agent-a');
    expect(hostAcceptsAgent(host, 'agent-a')).toBe(true);
  });
});
