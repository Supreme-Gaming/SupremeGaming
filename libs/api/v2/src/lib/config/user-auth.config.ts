import { AuthModuleOptions } from '../modules/auth/types/types';

export const ACCESS_COOKIE = 'sg_access';
export const REFRESH_COOKIE = 'sg_refresh';

const DEFAULT_ACCESS_TTL = '15m';
const DEFAULT_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function readCookie(req: { headers?: { cookie?: string } } | undefined, name: string): string | null {
  const header = req?.headers?.cookie;

  if (!header) {
    return null;
  }

  for (const part of header.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=');

    if (rawKey === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return null;
      }
    }
  }

  return null;
}

export function accessTokenFromRequest(
  req: { headers?: { cookie?: string; authorization?: string } } | undefined
): string | null {
  const authorization = req?.headers?.authorization;

  if (typeof authorization === 'string') {
    const match = /^Bearer\s+(\S+)/i.exec(authorization);

    if (match?.[1]) {
      return match[1];
    }
  }

  return readCookie(req, ACCESS_COOKIE);
}

export function userAuthOptions(): AuthModuleOptions {
  const secret = process.env.USER_JWT_SECRET;
  const expiresIn = process.env.USER_JWT_EXPIRES_IN || DEFAULT_ACCESS_TTL;
  const apiKey = process.env.STEAM_API_KEY;
  const realm = process.env.STEAM_REALM;
  const returnURL = process.env.STEAM_RETURN_URL;
  const prefix = (process.env.API_GLOBAL_PREFIX || 'api').replace(/^\/+|\/+$/g, '');
  const refreshTtlMs = Number.parseInt(process.env.USER_REFRESH_TTL_MS || String(DEFAULT_REFRESH_TTL_MS), 10);
  const successRedirect = process.env.AUTH_SUCCESS_REDIRECT || undefined;

  if (!secret || !apiKey || !realm || !returnURL) {
    const missing = [
      !secret ? 'USER_JWT_SECRET' : null,
      !apiKey ? 'STEAM_API_KEY' : null,
      !realm ? 'STEAM_REALM' : null,
      !returnURL ? 'STEAM_RETURN_URL' : null,
    ].filter((name): name is string => Boolean(name));

    throw new Error(`Missing required user auth environment variable(s): ${missing.join(', ')}`);
  }

  return {
    jwt: {
      secret,
      signOptions: {
        expiresIn,
      },
    },
    jwtStrategy: {
      secretOrKey: secret,
      jwtFromRequest: accessTokenFromRequest,
      ignoreExpiration: false,
    },
    steamStrategy: {
      returnURL,
      realm,
      apiKey,
    },
    session: {
      accessCookie: ACCESS_COOKIE,
      refreshCookie: REFRESH_COOKIE,
      cookieSecure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
      accessCookiePath: `/${prefix}`,
      refreshCookiePath: `/${prefix}/auth`,
      refreshTtlMs: Number.isFinite(refreshTtlMs) ? refreshTtlMs : DEFAULT_REFRESH_TTL_MS,
      successRedirect,
    },
  };
}
