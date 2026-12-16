import { existsSync, mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const EX_CONFIG = 78;
const REFRESH_AT_FRACTION = 0.75;
const MAX_SETTIMEOUT_MS = 2_147_483_647;
const DEFAULT_ACCESS_TTL_MS = 15 * 60 * 1000;
const DEFAULT_REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface Credentials {
  refreshToken: string;
  agentId: string;
}

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn?: number;
}

interface AccessTokenResponse {
  accessToken: string;
  expiresIn: number;
}

type TimerKind = 'access' | 'refresh';

/**
 * Access tokens are renewed at 75% of their own lifetime and do not rotate the refresh token.
 * The refresh token is rotated only at 75% of its lifetime, on reconnect, or when the server rejects the access token.
 */
export class AgentCredentialManager {
  private accessToken = '';
  private refreshToken = '';
  private accessExpiresAt = 0;
  private refreshExpiresAt = 0;
  private accessRenewTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshRotateTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshInFlight: Promise<void> | null = null;
  private readonly credentialsDir: string;
  private readonly credentialsFile: string;

  constructor(
    private readonly apiUrl: string,
    private readonly agentId: string,
    credentialsDir = join(homedir(), '.sg-agent')
  ) {
    this.credentialsDir = credentialsDir;
    this.credentialsFile = join(credentialsDir, 'credentials.json');
  }

  /**
   * Initialize credentials: register if first boot, otherwise refresh from persisted token.
   */
  async init(): Promise<void> {
    const registrationToken = process.env.REGISTRATION_TOKEN;
    const persisted = this.loadFromDisk();

    if (persisted) {
      console.log('[agent] Found persisted credentials, refreshing tokens...');
      await this.refresh();
    } else if (registrationToken) {
      console.log('[agent] First boot — exchanging registration token...');
      await this.register(registrationToken);
    } else {
      console.error('[agent] No credentials found and no REGISTRATION_TOKEN set. Cannot authenticate.');
      process.exit(EX_CONFIG);
    }
  }

  getAccessToken(): string {
    return this.accessToken;
  }

  getAgentId(): string {
    return this.agentId;
  }

  /**
   * Rotate the refresh token and issue a new access token.
   * Overlapping callers share one request.
   */
  refresh(): Promise<void> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.refreshOnce().finally(() => {
        this.refreshInFlight = null;
      });
    }

    return this.refreshInFlight;
  }

  stop(): void {
    this.clearTimer('access');
    this.clearTimer('refresh');
  }

  private async refreshOnce(): Promise<void> {
    const persisted = this.loadFromDisk();

    if (!persisted) {
      console.error('[agent] No refresh token available — cannot refresh');
      process.exit(EX_CONFIG);
    }

    const res = await fetch(`${this.apiUrl}/agents/token/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: persisted.refreshToken, agentId: this.agentId }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));

      if (body.action === 're-register') {
        console.error('[agent] Refresh token expired — agent must be re-registered by an admin');
        this.clearDisk();
        process.exit(EX_CONFIG);
      }

      throw new Error(`Token refresh failed: ${res.status} ${JSON.stringify(body)}`);
    }

    const data = (await res.json()) as TokenResponse;

    this.rememberSession(data);
    console.log('[agent] Tokens refreshed successfully');
  }

  private async renewAccess(): Promise<void> {
    if (this.refreshInFlight) {
      await this.refreshInFlight;
      return;
    }

    if (!this.accessToken) {
      return;
    }

    const res = await fetch(`${this.apiUrl}/agents/token/access`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Access token renewal failed: ${res.status} ${body}`);
    }

    const data = (await res.json()) as AccessTokenResponse;

    this.rememberAccess(data);
    console.log('[agent] Access token renewed');
  }

  private async register(registrationToken: string): Promise<void> {
    const res = await fetch(`${this.apiUrl}/agents/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationToken, agentId: this.agentId }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[agent] Registration failed: ${res.status} ${body}`);
      process.exit(EX_CONFIG);
    }

    const data = (await res.json()) as TokenResponse;

    this.rememberSession(data);
    console.log('[agent] Registration successful');
  }

  private rememberSession(data: TokenResponse): void {
    const now = Date.now();
    const accessTtlMs = positiveMs(data.expiresIn * 1000, DEFAULT_ACCESS_TTL_MS);
    const refreshTtlMs = this.resolveRefreshTtlMs(data.refreshExpiresIn);

    this.accessToken = data.accessToken;
    this.refreshToken = data.refreshToken;
    this.accessExpiresAt = now + accessTtlMs;
    this.refreshExpiresAt = now + refreshTtlMs;
    this.persistToDisk();
    this.scheduleAccessRenewal(now + accessTtlMs * REFRESH_AT_FRACTION);
    this.scheduleRefreshRotation(now + refreshTtlMs * REFRESH_AT_FRACTION);
  }

  private rememberAccess(data: AccessTokenResponse): void {
    const now = Date.now();
    const accessTtlMs = positiveMs(data.expiresIn * 1000, DEFAULT_ACCESS_TTL_MS);

    this.accessToken = data.accessToken;
    this.accessExpiresAt = now + accessTtlMs;
    this.scheduleAccessRenewal(now + accessTtlMs * REFRESH_AT_FRACTION);
  }

  private resolveRefreshTtlMs(refreshExpiresIn?: number): number {
    if (typeof refreshExpiresIn === 'number' && refreshExpiresIn > 0) {
      return refreshExpiresIn * 1000;
    }

    const configured = Number.parseInt(process.env.REFRESH_TOKEN_TTL_MS || '', 10);

    if (Number.isFinite(configured) && configured > 0) {
      return configured;
    }

    return DEFAULT_REFRESH_TOKEN_TTL_MS;
  }

  private scheduleAccessRenewal(dueAtMs: number): void {
    this.arm('access', dueAtMs, () => this.runAccessRenewal());
  }

  private scheduleRefreshRotation(dueAtMs: number): void {
    this.arm('refresh', dueAtMs, () => this.runRefreshRotation());
  }

  private async runAccessRenewal(): Promise<void> {
    try {
      await this.renewAccess();
    } catch (err) {
      console.error('[agent] Access token renewal failed:', err);
      const remaining = this.accessExpiresAt - Date.now();

      if (remaining > 5_000) {
        this.scheduleAccessRenewal(Date.now() + remaining / 2);
      }
    }
  }

  private async runRefreshRotation(): Promise<void> {
    try {
      await this.refresh();
    } catch (err) {
      console.error('[agent] Proactive token refresh failed:', err);
      const remaining = this.refreshExpiresAt - Date.now();

      if (remaining > 60_000) {
        this.scheduleRefreshRotation(Date.now() + remaining / 2);
      }
    }
  }

  private arm(which: TimerKind, dueAtMs: number, run: () => Promise<void>): void {
    this.clearTimer(which);

    const wait = Math.min(Math.max(dueAtMs - Date.now(), 0), MAX_SETTIMEOUT_MS);
    const timer = setTimeout(() => {
      this.setTimer(which, null);

      if (Date.now() + 1000 < dueAtMs) {
        this.arm(which, dueAtMs, run);
        return;
      }

      void run();
    }, wait);

    timer.unref?.();
    this.setTimer(which, timer);
  }

  private setTimer(which: TimerKind, timer: ReturnType<typeof setTimeout> | null): void {
    if (which === 'access') {
      this.accessRenewTimer = timer;
      return;
    }

    this.refreshRotateTimer = timer;
  }

  private clearTimer(which: TimerKind): void {
    const timer = which === 'access' ? this.accessRenewTimer : this.refreshRotateTimer;

    if (timer) {
      clearTimeout(timer);
    }

    this.setTimer(which, null);
  }

  private persistToDisk(): void {
    try {
      if (!existsSync(this.credentialsDir)) {
        mkdirSync(this.credentialsDir, { recursive: true, mode: 0o700 });
      }

      const data: Credentials = { refreshToken: this.refreshToken, agentId: this.agentId };
      writeFileSync(this.credentialsFile, JSON.stringify(data), { mode: 0o600 });
    } catch (err) {
      console.error('[agent] Failed to persist credentials:', err);
    }
  }

  private loadFromDisk(): Credentials | null {
    try {
      if (!existsSync(this.credentialsFile)) return null;

      const raw = readFileSync(this.credentialsFile, 'utf-8');
      const data = JSON.parse(raw) as Credentials;

      if (data.agentId !== this.agentId) {
        console.warn('[agent] Persisted credentials are for a different agent — ignoring');
        return null;
      }

      return data;
    } catch {
      return null;
    }
  }

  private clearDisk(): void {
    try {
      if (existsSync(this.credentialsFile)) {
        unlinkSync(this.credentialsFile);
      }
    } catch {
      // ignore
    }
  }
}

function positiveMs(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}
