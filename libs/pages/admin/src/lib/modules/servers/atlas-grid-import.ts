export interface AtlasImportDraft {
  game: 'atlas';
  port: number | null;
  mapName: string;
  clusterKey: string;
  shouldProcess: boolean;
  atlasRedisHost: string;
  atlasRedisPort: number | null;
  atlasRedisPassword?: string;
  host?: string;
  rconport?: number | null;
  rconpass?: string;
}

interface ServerGridFile {
  WorldAtlasId?: unknown;
  servers?: unknown;
}

interface ServerGridEntry {
  gridX?: unknown;
  gridY?: unknown;
  port?: unknown;
}

interface ServerOnlyFile {
  DatabaseConnections?: unknown;
}

interface DatabaseConnection {
  Name?: unknown;
  URL?: unknown;
  Port?: unknown;
  Password?: unknown;
}

/** Parse Atlas ServerGrid files into import drafts. */
export function parseAtlasGridImport(
  serverGridFileName: string,
  serverGridJson: string,
  serverOnlyFileName: string,
  serverOnlyJson: string
): AtlasImportDraft[] {
  if (serverGridFileName !== 'ServerGrid.json') {
    throw new Error('ServerGrid.json is required');
  }

  if (serverOnlyFileName !== 'ServerGrid.ServerOnly.json') {
    throw new Error('ServerGrid.ServerOnly.json is required');
  }

  const serverGrid = parseJson<ServerGridFile>(serverGridJson, 'ServerGrid.json is not valid JSON');
  const serverOnly = parseJson<ServerOnlyFile>(serverOnlyJson, 'ServerGrid.ServerOnly.json is not valid JSON');
  const clusterKey = readClusterKey(serverGrid.WorldAtlasId);
  const redis = readDefaultRedis(serverOnly.DatabaseConnections);
  const servers = readServers(serverGrid.servers);
  const seen = new Set<string>();

  const drafts = servers.map((server) => {
    const gridX = readGridX(server.gridX);
    const gridY = readGridY(server.gridY);
    const mapName = `${String.fromCharCode(65 + gridX)}${gridY + 1}`;

    if (seen.has(mapName)) {
      throw new Error(`Duplicate Atlas cell ${mapName}`);
    }

    seen.add(mapName);

    return {
      game: 'atlas' as const,
      port: readQueryPort(server.port, mapName),
      mapName,
      clusterKey,
      shouldProcess: false as const,
      atlasRedisHost: redis.host,
      atlasRedisPort: redis.port,
      ...(redis.password ? { atlasRedisPassword: redis.password } : {}),
      gridX,
      gridY,
    };
  });

  return drafts
    .sort((left, right) => left.gridX - right.gridX || left.gridY - right.gridY)
    .map((entry) => ({
      game: entry.game,
      port: entry.port,
      mapName: entry.mapName,
      clusterKey: entry.clusterKey,
      shouldProcess: entry.shouldProcess,
      atlasRedisHost: entry.atlasRedisHost,
      atlasRedisPort: entry.atlasRedisPort,
      ...(entry.atlasRedisPassword ? { atlasRedisPassword: entry.atlasRedisPassword } : {}),
    }));
}

function parseJson<T>(value: string, message: string): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(message);
  }
}

function readClusterKey(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error('WorldAtlasId is required');
  }

  if (value.includes(':')) {
    throw new Error('WorldAtlasId cannot contain :');
  }

  return value;
}

function readServers(value: unknown): ServerGridEntry[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('ServerGrid.json has no servers');
  }

  return value as ServerGridEntry[];
}

function readGridX(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > 25) {
    throw new Error('Atlas gridX must be between 0 and 25');
  }

  return value as number;
}

function readGridY(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0) {
    throw new Error('Atlas gridY must be 0 or greater');
  }

  return value as number;
}

function readQueryPort(value: unknown, mapName: string): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 65535) {
    throw new Error(`Atlas grid ${mapName} is missing query port`);
  }

  return value as number;
}

function readDefaultRedis(value: unknown): { host: string; port: number; password?: string } {
  if (!Array.isArray(value)) {
    throw new Error('Default Redis connection is required');
  }

  const connection = (value as DatabaseConnection[]).find((entry) => entry?.Name === 'Default');

  if (!connection || typeof connection.URL !== 'string' || connection.URL.length === 0) {
    throw new Error('Default Redis connection is required');
  }

  if (!Number.isInteger(connection.Port) || (connection.Port as number) < 1 || (connection.Port as number) > 65535) {
    throw new Error('Default Redis connection is required');
  }

  return {
    host: connection.URL,
    port: connection.Port as number,
    password: typeof connection.Password === 'string' && connection.Password.length > 0 ? connection.Password : undefined,
  };
}
