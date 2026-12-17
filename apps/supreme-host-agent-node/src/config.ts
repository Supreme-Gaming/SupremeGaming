import { existsSync, readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { dirname, join } from 'path';

export interface AgentConfigFile {
  agentId?: string;
  apiUrl?: string;
  redisHost?: string | number;
  redisPort?: string | number;
  gameDataIntervalMs?: string | number;
  registrationToken?: string;
  fsRoot?: string;
}

export interface LoadedAgentConfig {
  configPath: string | null;
  dataDir: string;
}

interface ConfigField {
  field: keyof AgentConfigFile;
  env: string;
  cli: string;
}

const CONFIG_FIELDS: ConfigField[] = [
  { field: 'agentId', env: 'AGENT_ID', cli: '--agent-id' },
  { field: 'apiUrl', env: 'API_URL', cli: '--api-url' },
  { field: 'redisHost', env: 'REDIS_HOST', cli: '--redis-host' },
  { field: 'redisPort', env: 'REDIS_PORT', cli: '--redis-port' },
  { field: 'gameDataIntervalMs', env: 'GAME_DATA_INTERVAL_MS', cli: '--game-data-interval-ms' },
  { field: 'registrationToken', env: 'REGISTRATION_TOKEN', cli: '--registration-token' },
  { field: 'fsRoot', env: 'AGENT_FS_ROOT', cli: '--fs-root' },
];

const CLI_FLAGS = new Set<string>([...CONFIG_FIELDS.map((field) => field.cli), '--config']);

const DEFAULTS: Record<string, string> = {
  REDIS_HOST: 'localhost',
  REDIS_PORT: '6379',
  GAME_DATA_INTERVAL_MS: '300000',
};

export function defaultDataDir(platform: NodeJS.Platform = process.platform, env: NodeJS.ProcessEnv = process.env): string {
  if (platform === 'win32') {
    const programData = env.ProgramData || 'C:\\ProgramData';

    return join(programData, 'SupremeGaming', 'agent');
  }

  return join(homedir(), '.sg-agent');
}

export function parseCliArgs(argv: string[]): Record<string, string> {
  const flags: Record<string, string> = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const eq = arg.indexOf('=');
    const name = eq === -1 ? arg : arg.slice(0, eq);

    if (!CLI_FLAGS.has(name)) {
      continue;
    }

    const inline = eq === -1 ? undefined : arg.slice(eq + 1);
    const value = inline !== undefined ? inline : argv[i + 1];

    if (value == null || value.startsWith('--')) {
      throw new Error(`Missing value for ${name}`);
    }

    flags[name] = value;

    if (inline === undefined) {
      i++;
    }
  }

  return flags;
}

export function readConfigFile(configPath: string): AgentConfigFile {
  let parsed: unknown;

  try {
    parsed = JSON.parse(readFileSync(configPath, 'utf8'));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read config file ${configPath}: ${message}`);
  }

  if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Config file ${configPath} must be a JSON object`);
  }

  return parsed as AgentConfigFile;
}

export function resolveConfigPath(input: { cliConfig?: string; execPath: string; dataDir: string }): string | null {
  if (input.cliConfig) {
    if (!existsSync(input.cliConfig)) {
      throw new Error(`Config file not found: ${input.cliConfig}`);
    }

    return input.cliConfig;
  }

  const besideExe = join(dirname(input.execPath), 'config.json');

  if (existsSync(besideExe)) {
    return besideExe;
  }

  const inDataDir = join(input.dataDir, 'config.json');

  if (existsSync(inDataDir)) {
    return inDataDir;
  }

  return null;
}

/**
 * Fill process env from CLI flags, then a JSON config file, then values already set.
 * Redis host, port, and the game-data interval fall back to the same defaults as the Docker image.
 */
export function applyAgentConfig(
  input: {
    argv?: string[];
    env?: NodeJS.ProcessEnv;
    execPath?: string;
    platform?: NodeJS.Platform;
  } = {}
): LoadedAgentConfig {
  const env = input.env ?? process.env;
  const argv = input.argv ?? process.argv.slice(2);
  const platform = input.platform ?? process.platform;
  const execPath = input.execPath ?? process.execPath;
  const dataDir = defaultDataDir(platform, env);
  const flags = parseCliArgs(argv);
  const configPath = resolveConfigPath({ cliConfig: flags['--config'], execPath, dataDir });
  const file = configPath ? readConfigFile(configPath) : {};

  for (const field of CONFIG_FIELDS) {
    const fromCli = flags[field.cli];
    const rawFile = file[field.field];
    const fromFile = rawFile != null && String(rawFile) !== '' ? String(rawFile) : undefined;
    const value = firstNonEmpty(fromCli, fromFile, env[field.env]);

    if (value != null) {
      env[field.env] = value;
    }
  }

  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (!env[key]) {
      env[key] = value;
    }
  }

  return { configPath, dataDir };
}

export function scrubRegistrationToken(configPath: string | null): void {
  if (!configPath || !existsSync(configPath)) {
    return;
  }

  const config = readConfigFile(configPath);

  if (config.registrationToken == null || config.registrationToken === '') {
    return;
  }

  delete config.registrationToken;
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
}

/**
 * Namespace URL plus the Engine.IO path.
 * The path follows the API_URL prefix (`/api/socket.io` when the URL ends in `/api`)
 * so the handshake is forwarded by the same route as REST.
 */
export function socketConnectionTarget(apiUrl: string): { url: string; path: string } {
  const url = new URL(apiUrl);
  const prefix = url.pathname.replace(/\/+$/, '');

  return {
    url: `${url.origin}/hosts`,
    path: prefix ? `${prefix}/socket.io` : '/socket.io',
  };
}

function firstNonEmpty(...values: Array<string | undefined>): string | undefined {
  for (const value of values) {
    if (value != null && value !== '') {
      return value;
    }
  }

  return undefined;
}
