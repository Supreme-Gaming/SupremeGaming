import { mkdtemp, readFile } from 'fs/promises';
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
});
