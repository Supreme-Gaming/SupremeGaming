import { accessTokenFromRequest, readCookie, userAuthOptions } from './user-auth.config';

describe('user auth cookies', () => {
  it('reads a named cookie', () => {
    expect(readCookie({ headers: { cookie: 'sg_refresh=abc%3D; sg_access=jwt' } }, 'sg_access')).toBe('jwt');
  });

  it('prefers the bearer token over the access cookie', () => {
    const token = accessTokenFromRequest({
      headers: {
        authorization: 'Bearer header-token',
        cookie: 'sg_access=cookie-token',
      },
    });

    expect(token).toBe('header-token');
  });

  it('falls back to the access cookie', () => {
    expect(accessTokenFromRequest({ headers: { cookie: 'sg_access=cookie-token' } })).toBe('cookie-token');
  });
});

describe('userAuthOptions', () => {
  const keys = [
    'USER_JWT_SECRET',
    'STEAM_API_KEY',
    'STEAM_REALM',
    'STEAM_RETURN_URL',
    'REDIS_HOST',
    'REDIS_PORT',
    'AUTH_RETURN_ORIGINS',
  ];

  const previous = new Map(keys.map((key) => [key, process.env[key]]));

  afterEach(() => {
    for (const [key, value] of previous) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  function setRequiredEnv(): void {
    process.env.USER_JWT_SECRET = 'secret';
    process.env.STEAM_API_KEY = 'steam-key';
    process.env.STEAM_REALM = 'http://localhost:3333';
    process.env.STEAM_RETURN_URL = 'http://localhost:3333/api/auth/steam/return';
    process.env.REDIS_HOST = 'redis.internal';
    process.env.REDIS_PORT = '6380';
    process.env.AUTH_RETURN_ORIGINS = 'http://localhost:4200/, https://supremegaming.gg';
  }

  it('throws when REDIS_HOST is missing', () => {
    setRequiredEnv();
    delete process.env.REDIS_HOST;

    expect(() => userAuthOptions()).toThrow(/REDIS_HOST/);
  });

  it('reads redis and normalizes return origins', () => {
    setRequiredEnv();

    const options = userAuthOptions();

    expect(options.redis).toEqual({ host: 'redis.internal', port: 6380 });
    expect(options.session.returnOrigins).toEqual(['http://localhost:4200', 'https://supremegaming.gg']);
    expect(options.session.returnCookie).toBe('sg_auth_return');
    expect(options.session.returnTtlMs).toBe(5 * 60 * 1000);
  });

  it('throws when a return origin is not a url', () => {
    setRequiredEnv();
    process.env.AUTH_RETURN_ORIGINS = 'not-a-url';

    expect(() => userAuthOptions()).toThrow(/AUTH_RETURN_ORIGINS/);
  });
});
