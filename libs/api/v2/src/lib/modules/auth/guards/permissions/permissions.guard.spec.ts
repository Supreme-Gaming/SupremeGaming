import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { Permission } from '../../enum/permissions.enum';
import { PermissionsGuard } from './permissions.guard';

function executionContext(user: unknown): ExecutionContext {
  return {
    getHandler: () => function handler() { return; },
    getClass: () => class HandlerClass {},
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('PermissionsGuard', () => {
  const reflector = {
    getAllAndOverride: jest.fn(),
  };
  const guard = new PermissionsGuard(reflector as unknown as Reflector);

  beforeEach(() => {
    reflector.getAllAndOverride.mockReset();
  });

  it('allows when the user has every required permission', () => {
    reflector.getAllAndOverride.mockReturnValue([Permission.Commands, Permission.ServerCreate]);

    const allowed = guard.canActivate(
      executionContext({
        permissions: [Permission.ServerDelete, Permission.Commands, Permission.ServerCreate],
      })
    );

    expect(allowed).toBe(true);
  });

  it('denies when one required permission is missing', () => {
    reflector.getAllAndOverride.mockReturnValue([Permission.Commands, Permission.ServerCreate]);

    const allowed = guard.canActivate(
      executionContext({
        permissions: [Permission.Commands],
      })
    );

    expect(allowed).toBe(false);
  });

  it('denies when the user is missing', () => {
    reflector.getAllAndOverride.mockReturnValue([Permission.Commands]);

    expect(guard.canActivate(executionContext(undefined))).toBe(false);
  });

  it('denies when permissions is empty', () => {
    reflector.getAllAndOverride.mockReturnValue([Permission.Commands]);

    expect(guard.canActivate(executionContext({ permissions: [] }))).toBe(false);
  });

  it('denies when permissions is not an array', () => {
    reflector.getAllAndOverride.mockReturnValue([Permission.Commands]);

    expect(guard.canActivate(executionContext({ permissions: 'commands' }))).toBe(false);
  });

  it('returns true when no permissions metadata is set', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(executionContext(undefined))).toBe(true);
  });

  it('returns true when permissions metadata is empty', () => {
    reflector.getAllAndOverride.mockReturnValue([]);

    expect(guard.canActivate(executionContext(undefined))).toBe(true);
  });
});
