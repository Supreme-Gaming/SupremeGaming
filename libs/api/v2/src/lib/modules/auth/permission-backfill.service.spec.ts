import { Permission } from './enum/permissions.enum';
import { PermissionBackfillService } from './permission-backfill.service';

const LEGACY_ADMIN_PERMISSIONS = [
  Permission.Commands,
  Permission.ServerCreate,
  Permission.ServerUpdate,
  Permission.ServerDelete,
  Permission.AgentManage,
];

describe('PermissionBackfillService', () => {
  it('grants admin.view, host.view, and host.create to users who already have every legacy admin permission', async () => {
    const admin = {
      permissions: [...LEGACY_ADMIN_PERMISSIONS],
      save: jest.fn(async function save(this: { permissions: string[] }) {
        return this;
      }),
    };
    const userModel = {
      find: jest.fn(() => ({
        exec: jest.fn(async () => [admin]),
      })),
    };
    const service = new PermissionBackfillService(userModel as never);

    await service.backfill();

    expect(admin.permissions).toEqual(
      expect.arrayContaining([
        ...LEGACY_ADMIN_PERMISSIONS,
        Permission.AdminView,
        Permission.HostView,
        Permission.HostCreate,
      ])
    );
    expect(admin.save).toHaveBeenCalled();
  });

  it('does not grant new permissions to users missing a legacy admin permission', async () => {
    const user = {
      permissions: [Permission.ServerCreate],
      save: jest.fn(),
    };
    const userModel = {
      find: jest.fn(() => ({
        exec: jest.fn(async () => [user]),
      })),
    };
    const service = new PermissionBackfillService(userModel as never);

    await service.backfill();

    expect(user.permissions).toEqual([Permission.ServerCreate]);
    expect(user.save).not.toHaveBeenCalled();
  });

  it('does not rewrite users who already have the new permissions', async () => {
    const admin = {
      permissions: [...LEGACY_ADMIN_PERMISSIONS, Permission.AdminView, Permission.HostView, Permission.HostCreate],
      save: jest.fn(),
    };
    const userModel = {
      find: jest.fn(() => ({
        exec: jest.fn(async () => [admin]),
      })),
    };
    const service = new PermissionBackfillService(userModel as never);

    await service.backfill();

    expect(admin.save).not.toHaveBeenCalled();
  });
});
