import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { SessionService } from './session.service';

const REFRESH_LIFETIME_FACTOR = 0.8;
const REFRESH_LOCK = 'sg-auth-refresh';
const REFRESH_CHANNEL = 'sg-auth-refresh';

type SessionStatus = 'unknown' | 'anonymous' | 'authenticated';

@Injectable({
  providedIn: 'root',
})
export class SessionLifecycle {
  private status: SessionStatus = 'unknown';
  private exp: number | null = null;
  private issuedAt: number | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<number> | null = null;
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(REFRESH_CHANNEL);

  constructor(private readonly sessions: SessionService) {
    this.channel?.addEventListener('message', (event: MessageEvent<{ exp?: number }>) => {
      if (typeof event.data?.exp === 'number') {
        this.accept(event.data.exp);
      }
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.refreshIfDue();
        }
      });
    }
  }

  public isAnonymous(): boolean {
    return this.status === 'anonymous';
  }

  /** Refresh once before the app starts. A missing or failed session still lets startup finish. */
  public async bootstrap(): Promise<void> {
    try {
      await this.refresh();
    } catch {
      return;
    }
  }

  public refresh(): Promise<number> {
    if (!this.inFlight) {
      this.inFlight = this.refreshExclusive().finally(() => {
        this.inFlight = null;
      });
    }

    return this.inFlight;
  }

  public endSession(): void {
    this.status = 'anonymous';
    this.exp = null;
    this.issuedAt = null;
    this.clearTimer();
  }

  private refreshIfDue(): void {
    if (this.status !== 'authenticated') {
      return;
    }

    const refreshAt = this.refreshAt();

    if (refreshAt !== null && Date.now() >= refreshAt) {
      this.refresh().catch(() => undefined);
    }
  }

  private async refreshExclusive(): Promise<number> {
    const expBeforeWait = this.exp;

    const run = async (): Promise<number> => {
      if (this.exp !== null && this.exp !== expBeforeWait && this.exp * 1000 > Date.now()) {
        return this.exp;
      }

      try {
        const session = await firstValueFrom(this.sessions.refresh());

        this.accept(session.exp);
        this.channel?.postMessage({ exp: session.exp });

        return session.exp;
      } catch (error) {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.endSession();
        }

        throw error;
      }
    };

    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      return navigator.locks.request(REFRESH_LOCK, run);
    }

    return run();
  }

  private accept(exp: number): void {
    this.status = 'authenticated';
    this.exp = exp;
    this.issuedAt = Date.now();
    this.schedule();
  }

  private schedule(): void {
    this.clearTimer();

    if (this.exp === null) {
      return;
    }

    const delay = this.getRefreshDelay();

    this.timer = setTimeout(() => {
      this.refresh().catch(() => undefined);
    }, delay);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /** Time at which 80% of this access token's lifetime has elapsed. */
  private refreshAt(): number | null {
    if (this.exp === null || this.issuedAt === null) {
      return null;
    }

    const lifetime = this.exp * 1000 - this.issuedAt;

    return this.issuedAt + lifetime * REFRESH_LIFETIME_FACTOR;
  }

  private getRefreshDelay(): number {
    const refreshAt = this.refreshAt();

    if (refreshAt === null) {
      return 0;
    }

    return Math.max(0, refreshAt - Date.now());
  }
}
