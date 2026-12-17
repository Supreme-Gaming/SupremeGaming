import { agentQueueName, HOST_AGENT_HEARTBEAT_QUEUE, HOST_AGENT_JOBS_QUEUE } from './queue';

describe('agentQueueName', () => {
  it('gives each agent its own jobs and heartbeat queues', () => {
    expect(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-a')).toBe('host-agent-jobs__agent-a');
    expect(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-b')).toBe('host-agent-jobs__agent-b');
    expect(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-a')).not.toBe(
      agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-b')
    );
    expect(agentQueueName(HOST_AGENT_HEARTBEAT_QUEUE, 'agent-a')).toBe('host-agent-heartbeat__agent-a');
  });

  it('strips colons so the name stays a single BullMQ queue', () => {
    expect(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent:1')).toBe('host-agent-jobs__agent_1');
  });
});
