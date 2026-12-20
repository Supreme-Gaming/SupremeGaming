import {
  agentQueueName,
  DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS,
  DEFAULT_GAME_DATA_INTERVAL_MS,
  FAILED_JOB_MAX_AGE_SECONDS,
  FAILED_JOB_MAX_COUNT,
  finishedJobRetention,
  gameDataCollectTimeoutMs,
  gameDataIntervalMs,
  HOST_AGENT_HEARTBEAT_QUEUE,
  HOST_AGENT_JOBS_QUEUE,
  pruneFinishedJobs,
} from './queue';

describe('agentQueueName', () => {
  it('gives each agent its own jobs and heartbeat queues', () => {
    expect(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-a')).toBe('host-agent-jobs__agent-a');
    expect(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-b')).toBe('host-agent-jobs__agent-b');
    expect(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-a')).not.toBe(agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent-b'));
    expect(agentQueueName(HOST_AGENT_HEARTBEAT_QUEUE, 'agent-a')).toBe('host-agent-heartbeat__agent-a');
  });

  it('rejects an agent id that contains a colon', () => {
    expect(() => agentQueueName(HOST_AGENT_JOBS_QUEUE, 'agent:1')).toThrow(
      "Agent id 'agent:1' cannot be used as a queue name because it contains ':'"
    );
  });
});

describe('gameDataCollectTimeoutMs', () => {
  it('defaults to 15 minutes, longer than the 5 minute schedule interval', () => {
    expect(DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS).toBe(900_000);
    expect(DEFAULT_GAME_DATA_COLLECT_TIMEOUT_MS).toBeGreaterThan(DEFAULT_GAME_DATA_INTERVAL_MS);
    expect(gameDataCollectTimeoutMs({})).toBe(900_000);
    expect(gameDataIntervalMs({})).toBe(DEFAULT_GAME_DATA_INTERVAL_MS);
  });

  it('reads GAME_DATA_COLLECT_TIMEOUT_MS when it is a positive number', () => {
    expect(gameDataCollectTimeoutMs({ GAME_DATA_COLLECT_TIMEOUT_MS: '120000' })).toBe(120_000);
    expect(gameDataCollectTimeoutMs({ GAME_DATA_COLLECT_TIMEOUT_MS: 'nope' })).toBe(900_000);
  });
});

describe('finishedJobRetention', () => {
  it('drops successful jobs and keeps a bounded failure history', () => {
    expect(finishedJobRetention.removeOnComplete).toEqual({ count: 0 });
    expect(finishedJobRetention.removeOnFail).toEqual({
      age: FAILED_JOB_MAX_AGE_SECONDS,
      count: FAILED_JOB_MAX_COUNT,
    });
  });
});

describe('pruneFinishedJobs', () => {
  it('removes every completed job and failures older than a day', async () => {
    const clean = jest.fn().mockResolvedValueOnce(['a']).mockResolvedValueOnce(['b', 'c']);
    const log = jest.spyOn(console, 'log').mockImplementation();

    await pruneFinishedJobs({ name: 'host-agent-jobs__agent-a', clean });

    expect(clean).toHaveBeenNthCalledWith(1, 0, 0, 'completed');
    expect(clean).toHaveBeenNthCalledWith(2, FAILED_JOB_MAX_AGE_SECONDS * 1000, 0, 'failed');
    expect(log).toHaveBeenCalledWith(
      '[agent] Pruned 1 completed and 2 failed job(s) from host-agent-jobs__agent-a (3 total)'
    );
    log.mockRestore();
  });
});
