import { mkdir, mkdtemp, readFile, writeFile } from 'fs/promises';
import { homedir, tmpdir } from 'os';
import { join } from 'path';

import { applyAgentConfig, defaultDataDir, scrubRegistrationToken, socketConnectionTarget } from './config';

describe('defaultDataDir', () => {
  it('uses ProgramData on Windows', () => {
    expect(defaultDataDir('win32', { ProgramData: 'D:\\ProgramData' })).toBe(
      join('D:\\ProgramData', 'SupremeGaming', 'agent')
    );
  });

  it('falls back to C:\\ProgramData when ProgramData is unset', () => {
    expect(defaultDataDir('win32', {})).toBe(join('C:\\ProgramData', 'SupremeGaming', 'agent'));
  });

  it('uses ~/.sg-agent on other platforms', () => {
    expect(defaultDataDir('linux', {})).toBe(join(homedir(), '.sg-agent'));
  });
});

describe('applyAgentConfig', () => {
  let root: string;
  let programData: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'sg-agent-config-'));
    programData = join(root, 'ProgramData');
    await mkdir(programData, { recursive: true });
  });

  function load(argv: string[] = [], env: NodeJS.ProcessEnv = {}, execDir = join(root, 'exe')) {
    const isolated: NodeJS.ProcessEnv = { ProgramData: programData, ...env };

    return {
      env: isolated,
      loaded: applyAgentConfig({
        argv,
        env: isolated,
        execPath: join(execDir, 'supreme-host-agent.exe'),
        platform: 'win32',
      }),
    };
  }

  it('prefers CLI flags over the config file and existing environment', async () => {
    const configPath = join(root, 'explicit.json');

    await writeFile(
      configPath,
      JSON.stringify({
        agentId: 'from-file',
        apiUrl: 'http://from-file',
        redisHost: 'file-redis',
      })
    );

    const { env, loaded } = load(['--config', configPath, '--agent-id', 'from-cli', '--api-url=http://from-cli'], {
      AGENT_ID: 'from-env',
      API_URL: 'http://from-env',
      REDIS_HOST: 'env-redis',
    });

    expect(loaded.configPath).toBe(configPath);
    expect(env.AGENT_ID).toBe('from-cli');
    expect(env.API_URL).toBe('http://from-cli');
    expect(env.REDIS_HOST).toBe('file-redis');
  });

  it('prefers the config file over existing environment and keeps env values the file omits', async () => {
    const configPath = join(root, 'explicit.json');

    await writeFile(configPath, JSON.stringify({ agentId: 'from-file', redisPort: 6380, registrationToken: '' }));

    const { env } = load(['--config', configPath], {
      AGENT_ID: 'from-env',
      API_URL: 'http://from-env',
      REGISTRATION_TOKEN: 'from-env-token',
    });

    expect(env.AGENT_ID).toBe('from-file');
    expect(env.API_URL).toBe('http://from-env');
    expect(env.REDIS_PORT).toBe('6380');
    expect(env.REGISTRATION_TOKEN).toBe('from-env-token');
    expect(env.REDIS_HOST).toBe('localhost');
    expect(env.GAME_DATA_INTERVAL_MS).toBe('300000');
  });

  it('uses config.json beside the executable before the data directory', async () => {
    const exeDir = join(root, 'exe');
    const dataDir = join(programData, 'SupremeGaming', 'agent');

    await mkdir(exeDir, { recursive: true });
    await mkdir(dataDir, { recursive: true });
    await writeFile(join(exeDir, 'config.json'), JSON.stringify({ agentId: 'beside', apiUrl: 'http://beside' }));
    await writeFile(join(dataDir, 'config.json'), JSON.stringify({ agentId: 'data-dir', apiUrl: 'http://data-dir' }));

    const { env, loaded } = load([], {}, exeDir);

    expect(loaded.configPath).toBe(join(exeDir, 'config.json'));
    expect(loaded.dataDir).toBe(dataDir);
    expect(env.AGENT_ID).toBe('beside');
    expect(env.API_URL).toBe('http://beside');
  });

  it('uses the data directory when nothing sits beside the executable', async () => {
    const dataDir = join(programData, 'SupremeGaming', 'agent');

    await mkdir(dataDir, { recursive: true });
    await writeFile(join(dataDir, 'config.json'), JSON.stringify({ agentId: 'from-data', apiUrl: 'http://data' }));

    const { env, loaded } = load([], { API_URL: 'http://from-env' });

    expect(loaded.configPath).toBe(join(dataDir, 'config.json'));
    expect(env.AGENT_ID).toBe('from-data');
    expect(env.API_URL).toBe('http://data');
  });

  it('applies defaults when no config file or environment is present', () => {
    const { env, loaded } = load();

    expect(loaded.configPath).toBeNull();
    expect(env.AGENT_ID).toBeUndefined();
    expect(env.API_URL).toBeUndefined();
    expect(env.REDIS_HOST).toBe('localhost');
    expect(env.REDIS_PORT).toBe('6379');
    expect(env.GAME_DATA_INTERVAL_MS).toBe('300000');
  });

  it('rejects a missing --config path', () => {
    expect(() => load(['--config', join(root, 'missing.json')])).toThrow(/Config file not found/);
  });

  it('rejects a flag with no value', () => {
    expect(() => load(['--agent-id'])).toThrow(/Missing value for --agent-id/);
  });

  it('rejects invalid JSON and non-object config files', async () => {
    const invalid = join(root, 'invalid.json');
    const arrayFile = join(root, 'array.json');

    await writeFile(invalid, '{');
    await writeFile(arrayFile, '[]');

    expect(() => load(['--config', invalid])).toThrow(/Failed to read config file/);
    expect(() => load(['--config', arrayFile])).toThrow(/must be a JSON object/);
  });
});

describe('socketConnectionTarget', () => {
  it('puts the engine path under the API prefix', () => {
    expect(socketConnectionTarget('https://api.example.com/api')).toEqual({
      url: 'https://api.example.com/hosts',
      path: '/api/socket.io',
    });
  });

  it('strips a trailing slash on the prefix', () => {
    expect(socketConnectionTarget('http://localhost:3333/api/')).toEqual({
      url: 'http://localhost:3333/hosts',
      path: '/api/socket.io',
    });
  });

  it('uses the default engine path when API_URL has no prefix', () => {
    expect(socketConnectionTarget('http://localhost:3333')).toEqual({
      url: 'http://localhost:3333/hosts',
      path: '/socket.io',
    });
  });
});

describe('scrubRegistrationToken', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'sg-agent-scrub-'));
  });

  it('removes registrationToken and leaves the other fields', async () => {
    const configPath = join(root, 'config.json');

    await writeFile(
      configPath,
      JSON.stringify({ agentId: 'host-1', apiUrl: 'http://api', registrationToken: 'one-time' }, null, 2)
    );

    scrubRegistrationToken(configPath);

    const saved = JSON.parse(await readFile(configPath, 'utf8'));

    expect(saved).toEqual({ agentId: 'host-1', apiUrl: 'http://api' });
    expect(saved.registrationToken).toBeUndefined();
  });

  it('leaves a file alone when the token is already absent', async () => {
    const configPath = join(root, 'config.json');
    const body = `${JSON.stringify({ agentId: 'host-1' }, null, 2)}\n`;

    await writeFile(configPath, body);
    scrubRegistrationToken(configPath);

    expect(await readFile(configPath, 'utf8')).toBe(body);
  });

  it('does nothing when no config file was loaded', () => {
    expect(() => scrubRegistrationToken(null)).not.toThrow();
    expect(() => scrubRegistrationToken(join(root, 'missing.json'))).not.toThrow();
  });
});
