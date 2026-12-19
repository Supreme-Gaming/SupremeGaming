import { Logger } from '@nestjs/common';

import { AuthReturnStore } from './auth-return.store';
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
    returnCookie: 'sg_auth_return',
    returnTtlMs: 600_000,
    returnOrigins: ['http://localhost:4200'],
  },
  redis: {
    host: 'localhost',
    port: 6379,
  },
};

function createStore() {
  const redis = {
    set: jest.fn().mockResolvedValue('OK'),
    getdel: jest.fn().mockResolvedValue(null),
    disconnect: jest.fn(),
  };
  const store = new AuthReturnStore(redis, options);

  return { store, redis };
}

function response() {
  return {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  };
}

describe('AuthReturnStore', () => {
  it('stores an allowed return url and sets the opaque cookie', async () => {
    const { store, redis } = createStore();
    const res = response();

    await store.rememberFromRequest({ query: { returnTo: 'http://localhost:4200/games/ark' } }, res);

    expect(redis.set).toHaveBeenCalledWith(
      expect.stringMatching(/^auth:return:[a-f0-9]{64}$/),
      'http://localhost:4200/games/ark',
      'EX',
      600
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'sg_auth_return',
      expect.stringMatching(/^[a-f0-9]{64}$/),
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/api/auth', maxAge: 600_000, secure: false })
    );
  });

  it('clears a previous cookie when returnTo is rejected', async () => {
    const { store, redis } = createStore();
    const res = response();

    await store.rememberFromRequest({ query: { returnTo: 'https://evil.example/phish' } }, res);

    expect(redis.set).not.toHaveBeenCalled();
    expect(res.cookie).not.toHaveBeenCalled();
    expect(res.clearCookie).toHaveBeenCalledWith('sg_auth_return', expect.objectContaining({ path: '/api/auth' }));
  });

  it('continues without a cookie when redis cannot store the return url', async () => {
    const { store, redis } = createStore();
    const res = response();

    redis.set.mockRejectedValue(new Error('redis down'));

    await expect(
      store.rememberFromRequest({ query: { returnTo: 'http://localhost:4200/games/ark' } }, res)
    ).resolves.toBeUndefined();
    expect(res.cookie).not.toHaveBeenCalled();
    expect(res.clearCookie).toHaveBeenCalled();
  });

  it('returns the stored url once and drops a value outside the allowlist', async () => {
    const { store, redis } = createStore();
    const res = response();
    const id = 'a'.repeat(64);

    redis.getdel.mockResolvedValue('http://localhost:4200/donate');

    await expect(
      store.takeReturnTo({ headers: { cookie: `sg_auth_return=${id}` } }, res)
    ).resolves.toBe('http://localhost:4200/donate');
    expect(redis.getdel).toHaveBeenCalledWith(`auth:return:${id}`);
    expect(res.clearCookie).toHaveBeenCalledWith('sg_auth_return', expect.objectContaining({ path: '/api/auth' }));

    redis.getdel.mockResolvedValue('https://evil.example/phish');

    await expect(store.takeReturnTo({ headers: { cookie: `sg_auth_return=${id}` } }, response())).resolves.toBeNull();
  });

  it('warns when the return key is missing', async () => {
    const { store, redis } = createStore();
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const id = 'b'.repeat(64);

    redis.getdel.mockResolvedValue(null);

    await expect(store.takeReturnTo({ headers: { cookie: `sg_auth_return=${id}` } }, response())).resolves.toBeNull();
    expect(warn).toHaveBeenCalledWith('Auth return key was missing; the redirect may have expired');

    warn.mockRestore();
  });

  it('ignores a cookie that is not a return id', async () => {
    const { store, redis } = createStore();

    await expect(
      store.takeReturnTo({ headers: { cookie: 'sg_auth_return=nope' } }, response())
    ).resolves.toBeNull();
    expect(redis.getdel).not.toHaveBeenCalled();
  });
});
