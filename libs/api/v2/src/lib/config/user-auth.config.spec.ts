import { accessTokenFromRequest, readCookie } from './user-auth.config';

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
