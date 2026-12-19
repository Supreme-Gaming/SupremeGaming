import { randomBytes } from 'crypto';

import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

import { readCookie } from '../../config/user-auth.config';
import { resolveReturnTo } from './return-to';
import { AuthModuleOptions, OPTIONS } from './types/types';

export const AUTH_RETURN_REDIS = 'AUTH_RETURN_REDIS';

const RETURN_KEY_PREFIX = 'auth:return:';
const RETURN_ID = /^[a-f0-9]{64}$/;

export interface AuthReturnRedis {
  set(key: string, value: string, expiryMode: 'EX', seconds: number): Promise<unknown>;
  getdel(key: string): Promise<string | null>;
  disconnect(): void;
}

interface ReturnCookieOptions {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax';
  path: string;
  maxAge?: number;
}

export interface ReturnCookieResponse {
  cookie(name: string, value: string, options: ReturnCookieOptions): void;
  clearCookie(name: string, options: ReturnCookieOptions): void;
}

@Injectable()
export class AuthReturnStore implements OnModuleDestroy {
  private readonly logger = new Logger(AuthReturnStore.name);

  constructor(
    @Inject(AUTH_RETURN_REDIS) private readonly redis: AuthReturnRedis,
    @Inject(OPTIONS) private readonly options: AuthModuleOptions
  ) {}

  public onModuleDestroy(): void {
    this.redis.disconnect();
  }

  public async rememberFromRequest(
    request: { query?: { returnTo?: string | string[] } },
    response: ReturnCookieResponse
  ): Promise<void> {
    const raw = request.query?.returnTo;
    const returnTo = resolveReturnTo(typeof raw === 'string' ? raw : undefined, this.options.session.returnOrigins);

    if (!returnTo) {
      this.warnRejectedReturn(raw);
      this.clearCookie(response);
      return;
    }

    const id = await this.remember(returnTo);

    if (!id) {
      this.clearCookie(response);
      return;
    }

    response.cookie(this.options.session.returnCookie, id, this.cookieOptions(this.options.session.returnTtlMs));
  }

  public async takeReturnTo(
    request: { headers?: { cookie?: string } },
    response: ReturnCookieResponse
  ): Promise<string | null> {
    const id = readCookie(request, this.options.session.returnCookie);

    this.clearCookie(response);

    if (!id || !RETURN_ID.test(id)) {
      return null;
    }

    try {
      const stored = await this.redis.getdel(this.key(id));

      if (!stored) {
        this.logger.warn('Auth return key was missing; the redirect may have expired');
        return null;
      }

      const returnTo = resolveReturnTo(stored, this.options.session.returnOrigins);

      if (!returnTo) {
        this.logger.warn(`Rejected auth return target: ${stored}`);
        return null;
      }

      return returnTo;
    } catch (error) {
      this.logger.error(this.failureMessage('read', error));
      return null;
    }
  }

  private async remember(returnTo: string): Promise<string | null> {
    const id = randomBytes(32).toString('hex');

    try {
      await this.redis.set(this.key(id), returnTo, 'EX', Math.ceil(this.options.session.returnTtlMs / 1000));

      return id;
    } catch (error) {
      this.logger.error(this.failureMessage('store', error));
      return null;
    }
  }

  private warnRejectedReturn(raw: string | string[] | undefined): void {
    const attempted = typeof raw === 'string' ? raw : raw?.join(', ');

    if (!attempted) {
      return;
    }

    this.logger.warn(`Rejected auth return target: ${attempted}`);
  }

  private clearCookie(response: ReturnCookieResponse): void {
    response.clearCookie(this.options.session.returnCookie, this.cookieOptions());
  }

  private cookieOptions(maxAge?: number): ReturnCookieOptions {
    return {
      httpOnly: true,
      secure: this.options.session.cookieSecure,
      sameSite: 'lax',
      path: this.options.session.authCookiePath,
      maxAge,
    };
  }

  private key(id: string): string {
    return `${RETURN_KEY_PREFIX}${id}`;
  }

  private failureMessage(action: 'store' | 'read', error: unknown): string {
    const message = error instanceof Error ? error.message : 'unknown error';

    return `Failed to ${action} auth return location: ${message}`;
  }
}
