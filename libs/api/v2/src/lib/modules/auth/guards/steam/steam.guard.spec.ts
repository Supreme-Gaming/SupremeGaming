import { ExecutionContext } from '@nestjs/common';

import { AuthReturnStore } from '../../auth-return.store';
import { SteamGuard } from './steam.guard';

describe('SteamGuard', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  function createGuard() {
    const returns = {
      rememberFromRequest: jest.fn().mockResolvedValue(undefined),
    };
    const guard = new SteamGuard(returns as unknown as AuthReturnStore);

    jest.spyOn(Object.getPrototypeOf(SteamGuard.prototype), 'canActivate').mockResolvedValue(true);

    return { guard, returns };
  }

  function context(path: string, returnTo?: string): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ path, query: { returnTo } }),
        getResponse: () => ({ cookie: jest.fn(), clearCookie: jest.fn() }),
      }),
    } as ExecutionContext;
  }

  it('stores returnTo before leaving for Steam', async () => {
    const { guard, returns } = createGuard();
    const ctx = context('/api/auth/steam', 'http://localhost:4200/games');

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(returns.rememberFromRequest).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/api/auth/steam', query: { returnTo: 'http://localhost:4200/games' } }),
      expect.anything()
    );
  });

  it('does not store returnTo on the steam callback', async () => {
    const { guard, returns } = createGuard();

    await guard.canActivate(context('/api/auth/steam/return', 'http://localhost:4200/games'));

    expect(returns.rememberFromRequest).not.toHaveBeenCalled();
  });
});
