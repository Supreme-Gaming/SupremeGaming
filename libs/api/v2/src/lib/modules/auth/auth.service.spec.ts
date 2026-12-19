import { createHash } from 'crypto';

import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AuthService } from './auth.service';
import { AuthModuleOptions } from './types/types';

const options: AuthModuleOptions = {
  jwt: { secret: 'test-secret' },
  jwtStrategy: {
    jwtFromRequest: () => null,
    secretOrKey: 'test-secret',
    ignoreExpiration: false,
  },
  steamStrategy: {
    returnURL: 'http://localhost/auth/steam/return',
    realm: 'http://localhost/',
    apiKey: 'steam-key',
  },
  session: {
    accessCookie: 'sg_access',
    refreshCookie: 'sg_refresh',
    cookieSecure: false,
    accessCookiePath: '/api',
    authCookiePath: '/api/auth',
    refreshTtlMs: 60_000,
    successRedirect: 'http://localhost:3333/admin',
    returnCookie: 'sg_auth_return',
    returnTtlMs: 600_000,
    returnOrigins: ['http://localhost:4200'],
  },
  redis: {
    host: 'localhost',
    port: 6379,
  },
};

function hash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function createService(
  users: Array<{ id: string; active?: boolean; permissions?: string[] }> = [],
  links: Array<{ user: string; provider: string; steamName?: string }> = []
) {
  const records: any[] = [];
  const jwtService = {
    sign: jest.fn().mockReturnValue('signed-token'),
    decode: jest.fn().mockReturnValue({ exp: 1_700_000_000 }),
  };
  const userModel = {
    findById: jest.fn(async (id: string) => users.find((user) => user.id === id) ?? null),
  };
  const userLinkModel = {
    findOne: jest.fn(
      async (query: { user: string; provider: string }) =>
        links.find((link) => link.user === query.user && link.provider === query.provider) ?? null
    ),
  };
  const refreshTokenModel = {
    create: jest.fn(async (data: Record<string, unknown>) => {
      const doc = {
        ...data,
        save: jest.fn(async () => doc),
      };

      records.push(doc);

      return doc;
    }),
    findOne: jest.fn(
      async (query: { tokenHash: string }) => records.find((record) => record.tokenHash === query.tokenHash) ?? null
    ),
    updateMany: jest.fn(async (query: { userId: string }, update: { revoked: boolean }) => {
      for (const record of records) {
        if (record.userId === query.userId) {
          record.revoked = update.revoked;
        }
      }
    }),
  };
  const service = new AuthService(
    jwtService as unknown as JwtService,
    userModel as any,
    refreshTokenModel as any,
    userLinkModel as any,
    options
  );

  return { service, jwtService, records, userModel, userLinkModel };
}

describe('AuthService', () => {
  it('signs a stateless access token and stores only the refresh token hash', async () => {
    const { service, jwtService, records } = createService();

    const session = await service.issueSession({
      _id: { toString: () => 'user-1' },
      active: true,
      permissions: ['commands'],
    });

    expect(jwtService.sign).toHaveBeenCalledTimes(1);
    expect(jwtService.sign).toHaveBeenCalledWith({ sub: 'user-1', permissions: ['commands'] });
    expect(session.accessToken).toBe('signed-token');
    expect(session.exp).toBe(1_700_000_000);
    expect(records).toHaveLength(1);
    expect(records[0].userId).toBe('user-1');
    expect(records[0].tokenHash).toBe(hash(session.refreshToken));
    expect(records[0].tokenHash).not.toBe(session.refreshToken);
  });

  it('refuses to issue a session when the user is disabled', async () => {
    const { service, jwtService, records } = createService();

    await expect(
      service.issueSession({
        _id: { toString: () => 'user-1' },
        active: false,
        permissions: ['commands'],
      })
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(jwtService.sign).not.toHaveBeenCalled();
    expect(records).toHaveLength(0);
  });

  it('rotates the refresh token and reloads permissions', async () => {
    const { service, jwtService, records } = createService([{ id: 'user-1', active: true, permissions: ['server.create'] }]);
    const issued = await service.issueSession({
      _id: { toString: () => 'user-1' },
      active: true,
      permissions: ['commands'],
    });

    jwtService.sign.mockReturnValueOnce('next-token');
    jwtService.decode.mockReturnValueOnce({ exp: 1_700_000_100 });

    const refreshed = await service.refresh({
      headers: { cookie: `sg_refresh=${issued.refreshToken}` },
    });

    expect(records[0].revoked).toBe(true);
    expect(records).toHaveLength(2);
    expect(records[1].revoked).toBe(false);
    expect(jwtService.sign).toHaveBeenLastCalledWith({ sub: 'user-1', permissions: ['server.create'] });
    expect(refreshed.accessToken).toBe('next-token');
    expect(refreshed.refreshToken).not.toBe(issued.refreshToken);
  });

  it('rejects a disabled user on refresh and revokes that token', async () => {
    const { service, records } = createService([{ id: 'user-1', active: false, permissions: ['commands'] }]);
    const issued = await service.issueSession({
      _id: { toString: () => 'user-1' },
      active: true,
      permissions: ['commands'],
    });

    await expect(service.refresh({ headers: { cookie: `sg_refresh=${issued.refreshToken}` } })).rejects.toBeInstanceOf(
      UnauthorizedException
    );
    expect(records[0].revoked).toBe(true);
    expect(records).toHaveLength(1);
  });

  it('revokes every refresh token for the user when a revoked token is presented again', async () => {
    const { service, records } = createService([{ id: 'user-1', active: true, permissions: [] }]);
    const first = await service.issueSession({
      _id: { toString: () => 'user-1' },
      active: true,
      permissions: [],
    });

    await service.refresh({ headers: { cookie: `sg_refresh=${first.refreshToken}` } });

    await expect(service.refresh({ headers: { cookie: `sg_refresh=${first.refreshToken}` } })).rejects.toBeInstanceOf(
      UnauthorizedException
    );
    expect(records.every((record) => record.revoked)).toBe(true);
  });

  it('writes and clears httpOnly cookies', async () => {
    const { service } = createService();
    const response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    };
    const session = await service.issueSession({
      _id: { toString: () => 'user-1' },
      permissions: [],
    });

    service.writeSessionCookies(response, session);
    service.clearSessionCookies(response);

    expect(response.cookie).toHaveBeenCalledWith(
      'sg_access',
      'signed-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/api', secure: false })
    );
    expect(response.cookie).toHaveBeenCalledWith(
      'sg_refresh',
      session.refreshToken,
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/api/auth' })
    );
    expect(response.clearCookie).toHaveBeenCalledWith('sg_access', expect.objectContaining({ path: '/api' }));
    expect(response.clearCookie).toHaveBeenCalledWith('sg_refresh', expect.objectContaining({ path: '/api/auth' }));
  });

  it('returns the steam link display name for the session user', async () => {
    const { service } = createService([], [{ user: 'user-1', provider: 'steam', steamName: 'Edgar' }]);

    await expect(service.sessionInfo({ id: 'user-1', permissions: ['commands'] })).resolves.toEqual({
      id: 'user-1',
      permissions: ['commands'],
      displayName: 'Edgar',
    });
  });

  it('rejects session info when the user has no steam link', async () => {
    const { service } = createService();

    await expect(service.sessionInfo({ id: 'user-1', permissions: [] })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
