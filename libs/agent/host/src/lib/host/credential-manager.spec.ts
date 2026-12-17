import { mkdtemp, readFile, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { AgentCredentialManager } from './credential-manager';

describe('AgentCredentialManager', () => {
  const originalFetch = global.fetch;
  let dir: string;
  let manager: AgentCredentialManager | null = null;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'sg-agent-creds-'));
    process.env.REGISTRATION_TOKEN = 'registration-token';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 900 }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    manager?.stop();
    manager = null;
    global.fetch = originalFetch;
    delete process.env.REGISTRATION_TOKEN;
    jest.useRealTimers();
  });

  it('persists credentials in the provided directory', async () => {
    manager = new AgentCredentialManager('http://api.example', 'agent-1', dir);

    await manager.init();

    const saved = JSON.parse(await readFile(join(dir, 'credentials.json'), 'utf8'));

    expect(saved).toEqual({ refreshToken: 'refresh', agentId: 'agent-1' });
    expect(global.fetch).toHaveBeenCalledWith(
      'http://api.example/agents/register',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('shares one request when refresh overlaps', async () => {
    await writeFile(join(dir, 'credentials.json'), JSON.stringify({ refreshToken: 'old', agentId: 'agent-1' }));

    let release: (value: unknown) => void = () => undefined;
    const gate = new Promise((resolve) => {
      release = resolve;
    });

    global.fetch = jest.fn().mockImplementation(() =>
      gate.then(() => ({
        ok: true,
        json: async () => ({ accessToken: 'next', refreshToken: 'next-refresh', expiresIn: 900 }),
      }))
    ) as unknown as typeof fetch;

    manager = new AgentCredentialManager('http://api.example', 'agent-1', dir);

    const first = manager.refresh();
    const second = manager.refresh();
    release(undefined);
    await Promise.all([first, second]);

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(manager.getAccessToken()).toBe('next');
  });

  it('renews the access token at 75% of its life without rotating the refresh token', async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn().mockImplementation((url: string) =>
      Promise.resolve({
        ok: true,
        json: async () =>
          String(url).includes('/token/access')
            ? { accessToken: 'renewed', expiresIn: 1000 }
            : { accessToken: 'access', refreshToken: 'refresh', expiresIn: 1000, refreshExpiresIn: 100_000 },
        text: async () => '',
      })
    ) as unknown as typeof fetch;

    manager = new AgentCredentialManager('http://api.example', 'agent-1', dir);
    await manager.init();

    await jest.advanceTimersByTimeAsync(12 * 60 * 1000);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1000 * 0.75 * 1000 - 12 * 60 * 1000);

    const calls = (global.fetch as jest.Mock).mock.calls;
    expect(calls).toHaveLength(2);
    expect(String(calls[1][0])).toContain('/agents/token/access');
    expect(calls[1][1]).toEqual(expect.objectContaining({ headers: { Authorization: 'Bearer access' } }));
    expect(manager.getAccessToken()).toBe('renewed');
    expect(JSON.parse(await readFile(join(dir, 'credentials.json'), 'utf8'))).toEqual({
      refreshToken: 'refresh',
      agentId: 'agent-1',
    });
  });

  it('rotates the refresh token at 75% of its life', async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn().mockImplementation((url: string) =>
      Promise.resolve({
        ok: true,
        json: async () =>
          String(url).includes('/token/refresh')
            ? { accessToken: 'rotated', refreshToken: 'rotated-refresh', expiresIn: 100_000, refreshExpiresIn: 1000 }
            : { accessToken: 'access', refreshToken: 'refresh', expiresIn: 100_000, refreshExpiresIn: 1000 },
        text: async () => '',
      })
    ) as unknown as typeof fetch;

    manager = new AgentCredentialManager('http://api.example', 'agent-1', dir);
    await manager.init();

    await jest.advanceTimersByTimeAsync(12 * 60 * 1000);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1000 * 0.75 * 1000 - 12 * 60 * 1000);

    const calls = (global.fetch as jest.Mock).mock.calls;
    expect(calls).toHaveLength(2);
    expect(String(calls[1][0])).toContain('/agents/token/refresh');
    expect(manager.getAccessToken()).toBe('rotated');
    expect(JSON.parse(await readFile(join(dir, 'credentials.json'), 'utf8'))).toEqual({
      refreshToken: 'rotated-refresh',
      agentId: 'agent-1',
    });
  });

  it('waits out the full 75% when that delay is longer than a single timer', async () => {
    jest.useFakeTimers();

    const refreshSeconds = 40 * 24 * 60 * 60;
    const refreshDueMs = refreshSeconds * 0.75 * 1000;
    const maxTimerMs = 2_147_483_647;

    global.fetch = jest.fn().mockImplementation((url: string) =>
      Promise.resolve({
        ok: true,
        json: async () => ({
          accessToken: String(url).includes('/token/refresh') ? 'rotated' : 'access',
          refreshToken: String(url).includes('/token/refresh') ? 'rotated-refresh' : 'refresh',
          expiresIn: 80 * 24 * 60 * 60,
          refreshExpiresIn: refreshSeconds,
        }),
        text: async () => '',
      })
    ) as unknown as typeof fetch;

    manager = new AgentCredentialManager('http://api.example', 'agent-1', dir);
    await manager.init();

    await jest.advanceTimersByTimeAsync(maxTimerMs);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(refreshDueMs - maxTimerMs);

    const calls = (global.fetch as jest.Mock).mock.calls;
    expect(calls).toHaveLength(2);
    expect(String(calls[1][0])).toContain('/agents/token/refresh');
    expect(manager.getAccessToken()).toBe('rotated');
  });
});
