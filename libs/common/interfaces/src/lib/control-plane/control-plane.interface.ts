export interface HostCpuInfo {
  model: string;
  cores: number;
  speedMhz: number;
}

export interface HostMemoryInfo {
  totalBytes: number;
  freeBytes: number;
}

export interface HostDiskInfo {
  path: string;
  totalBytes: number;
  freeBytes: number;
  availableBytes: number;
}

export interface HostNetworkAddress {
  address: string;
  family: string;
  internal: boolean;
  mac: string;
}

export interface HostNetworkInterfaceInfo {
  name: string;
  addresses: HostNetworkAddress[];
}

export interface HostNetworkInfo {
  interfaces: HostNetworkInterfaceInfo[];
  publicIp: string | null;
}

export interface HostOsInfo {
  platform: string;
  release: string;
  arch: string;
}

export interface HostSystemInfo {
  cpu: HostCpuInfo;
  memory: HostMemoryInfo;
  disks: HostDiskInfo[];
  network: HostNetworkInfo;
  hostname: string;
  os: HostOsInfo;
}

export interface HostServerRecord {
  id: string;
  agentId?: string;
  status?: string;
  hostname?: string;
  system?: HostSystemInfo;
  timestamp?: string;
  lastHeartbeat?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisteredGameServer {
  id: string;
  host: string;
  port: number;
  rconport: number;
  game: string;
  mapName?: string;
  clusterKey?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateGameServerPayload {
  host: string;
  port: number;
  rconport: number;
  game: string;
  rconpass: string;
  mapName?: string;
  clusterKey?: string;
  shouldProcess?: boolean;
  serverDirectory?: string;
  serverAltDir?: string;
  atlasRedisHost?: string;
  atlasRedisPort?: number;
  atlasRedisPassword?: string;
}

export interface CreateGameServersPayload {
  servers: CreateGameServerPayload[];
}

export interface AdminGameServerRecord extends RegisteredGameServer {
  rconpass: string;
  shouldProcess?: boolean;
  serverDirectory?: string;
  serverAltDir?: string;
  atlasRedisHost?: string;
  atlasRedisPort?: number;
  atlasRedisPassword?: string;
}

export interface UpdateGameServerPayload {
  host?: string;
  port?: number;
  rconport?: number;
  game?: string;
  rconpass?: string;
  mapName?: string;
  clusterKey?: string;
  shouldProcess?: boolean;
  serverDirectory?: string;
  serverAltDir?: string;
  atlasRedisHost?: string;
  atlasRedisPort?: number;
  atlasRedisPassword?: string;
}
