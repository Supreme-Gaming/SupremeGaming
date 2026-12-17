import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  function createController() {
    const authService = {
      issueSession: jest.fn().mockResolvedValue({
        accessToken: 'access',
        refreshToken: 'refresh',
        exp: 1_700_000_000,
      }),
      writeSessionCookies: jest.fn(),
      successRedirect: jest.fn().mockReturnValue(undefined),
      refresh: jest.fn().mockResolvedValue({
        accessToken: 'next-access',
        refreshToken: 'next-refresh',
        exp: 1_700_000_100,
      }),
      revokeRefresh: jest.fn().mockResolvedValue(undefined),
      clearSessionCookies: jest.fn(),
    };
    const controller = new AuthController(authService as unknown as AuthService);

    return { controller, authService };
  }

  it('sets session cookies and redirects after Steam login', async () => {
    const { controller, authService } = createController();
    const response = {
      redirect: jest.fn(),
      json: jest.fn(),
    };

    authService.successRedirect.mockReturnValue('http://localhost:3333/admin');

    await controller.returnCallback({ user: { _id: 'user-1' } }, response as any);

    expect(authService.issueSession).toHaveBeenCalledWith({ _id: 'user-1' });
    expect(authService.writeSessionCookies).toHaveBeenCalled();
    expect(response.redirect).toHaveBeenCalledWith('http://localhost:3333/admin');
    expect(response.json).not.toHaveBeenCalled();
  });

  it('returns only the expiry when no redirect is configured', async () => {
    const { controller, authService } = createController();
    const response = {
      redirect: jest.fn(),
      json: jest.fn(),
    };

    await controller.returnCallback({ user: { _id: 'user-1' } }, response as any);

    expect(response.json).toHaveBeenCalledWith({ exp: 1_700_000_000 });
    expect(response.redirect).not.toHaveBeenCalled();
  });

  it('logout revokes the refresh token and clears cookies', async () => {
    const { controller, authService } = createController();
    const request = { headers: { cookie: 'sg_refresh=abc' } };
    const response = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
    };

    await controller.logout(request, response as any);

    expect(authService.revokeRefresh).toHaveBeenCalledWith(request);
    expect(authService.clearSessionCookies).toHaveBeenCalledWith(response);
    expect(response.status).toHaveBeenCalledWith(204);
  });
});
