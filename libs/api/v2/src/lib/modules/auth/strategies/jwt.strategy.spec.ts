import { UnauthorizedException } from '@nestjs/common';

import { JwtStrategy } from './jwt.strategy';
import { AuthModuleOptions } from '../types/types';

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
    refreshTtlMs: 1000,
    returnCookie: 'sg_auth_return',
    returnTtlMs: 600_000,
    returnOrigins: [],
  },
  redis: {
    host: 'localhost',
    port: 6379,
  },
};

describe('JwtStrategy', () => {
  const strategy = new JwtStrategy(options);

  it('returns id and permissions from the token payload', () => {
    expect(
      strategy.validate({
        sub: 'user-1',
        permissions: ['commands', 'server.create'],
      })
    ).toEqual({
      id: 'user-1',
      permissions: ['commands', 'server.create'],
    });
  });

  it('defaults missing permissions to an empty list', () => {
    expect(strategy.validate({ sub: 'user-2' })).toEqual({
      id: 'user-2',
      permissions: [],
    });
  });

  it('rejects a payload without a subject', () => {
    expect(() => strategy.validate({})).toThrow(UnauthorizedException);
  });
});
