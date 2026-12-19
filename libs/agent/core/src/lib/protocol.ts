export const AGENT_SOCKET_EVENTS = {
  COMMAND: 'command',
  COMMAND_PROGRESS: 'command:progress',
  CONFIGURATION: 'configuration',
} as const;

export const AGENT_COMMAND_TYPES = {
  LIST_DIRECTORY: 'list-directory',
  RUN_JOB: 'run-job',
  CANCEL_JOB: 'cancel-job',
} as const;

export const AGENT_GAME_TYPES = {
  ARK_ASCENDED: 'ark-ascended',
  ARK_EVOLVED: 'ark-evolved',
  ATLAS: 'atlas',
} as const;

export const AGENT_JOB_TYPES = {
  COLLECT_GAME_DATA: 'collect-game-data',
} as const;

export type AgentCommandType = (typeof AGENT_COMMAND_TYPES)[keyof typeof AGENT_COMMAND_TYPES] | string;

export type AgentCommandStatus = 'queued' | 'accepted' | 'running' | 'succeeded' | 'failed' | 'rejected';

export const TERMINAL_AGENT_COMMAND_STATUSES: ReadonlySet<AgentCommandStatus> = new Set(['succeeded', 'failed', 'rejected']);

export function isTerminalAgentCommandStatus(status: AgentCommandStatus): boolean {
  return TERMINAL_AGENT_COMMAND_STATUSES.has(status);
}

export interface AgentCommand<T = unknown> {
  requestId: string;
  type: AgentCommandType;
  payload: T;
  issuedAt: string;
}

export interface AgentCommandErrorBody {
  code: string;
  message: string;
}

export interface AgentCommandProgress<T = unknown> {
  requestId: string;
  status: AgentCommandStatus;
  /** 0–100, when status is `running`. */
  progress?: number;
  message?: string;
  data?: T;
  error?: AgentCommandErrorBody;
  timestamp: string;
}

export interface ListDirectoryPayload {
  path: string;
}

export interface DirectoryEntry {
  name: string;
  path: string;
  type: 'file' | 'directory' | 'other';
  sizeBytes?: number;
  modifiedAt?: string;
}

export interface ListDirectoryResult {
  path: string;
  truncated: boolean;
  entries: DirectoryEntry[];
}

export interface AgentGameServerConfig {
  _id: string;
  host: string;
  port: number;
  rconport: number;
  rconpass?: string;
  game: string;
  shouldProcess: boolean;
  serverDirectory?: string;
  serverAltDir?: string;
  mapName?: string;
  clusterKey?: string;
  atlasRedisHost?: string;
  atlasRedisPort?: number;
  atlasRedisPassword?: string;
}

export interface AgentHostConfiguration {
  hostId: string;
  /** Authenticated agent that owns this host. Agents drop a payload for someone else. */
  agentId: string;
  servers: AgentGameServerConfig[];
}

export interface RunJobPayload {
  job: typeof AGENT_JOB_TYPES.COLLECT_GAME_DATA | string;
  serverId: string;
}

export interface CancelJobPayload {
  job: typeof AGENT_JOB_TYPES.COLLECT_GAME_DATA | string;
  serverId: string;
}

/**
 * Flattened player snapshot. ARK field names match `@supremegaming/ark-files`.
 * Atlas fills `characterName`, `playerId`, `tribeId`, and `fileUpdated` from `playerinfo`.
 * `steamId` and `hostPort` are set when `PlayerDataId` joins a current grid; `hostPort` is not stored.
 */
export interface GameDataPlayer {
  playerName?: string;
  level?: number;
  totalEngramPoints?: number;
  characterName?: string;
  tribeId: number | null;
  eosId?: string;
  steamId?: string;
  playerId: number;
  fileCreated?: string;
  fileUpdated?: string;
  hostPort?: string;
}

/**
 * Flattened tribe snapshot — no nested `players` cycle.
 * Ark-files calls the in-game id `id`. Stored and lookup documents call it `tribeId`,
 * because `id` on a lookup is the document id.
 */
export interface GameDataTribe {
  name?: string;
  ownerId?: number;
  tribeId: number;
  tribeLogs?: string[];
  tribeMemberNames?: string[];
  fileCreated?: string;
  fileUpdated?: string;
}

export interface GameDataSnapshot {
  game: string;
  collectedAt: string;
  clusterKey?: string;
  players: GameDataPlayer[];
  tribes: GameDataTribe[];
}

/** 25 MiB. Each upload body stays under the JSON limit in `apps/data-api-nest`. */
export const GAME_DATA_UPLOAD_LIMIT_BYTES = 25 * 1024 * 1024;

export interface CollectGameDataJobResult {
  serverId: string;
  game: string;
  playerCount: number;
  tribeCount: number;
  collectedAt: string;
}
