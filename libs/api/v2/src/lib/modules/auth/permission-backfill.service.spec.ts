import { Permission } from './enum/permissions.enum';
import { PermissionBackfillService } from './permission-backfill.service';

describe('PermissionBackfillService', () => {
  it('grants admin.view, host.view, host.create, and payments.read to the sudo admin', async () => {
    const sudoAdmin = {
      permissions: [Permission.Commands],
      save: jest.fn(async function save(this: { permissions: string[] }) {
        return this;
      }),
    };
    const sort = jest.fn().mockReturnValue({
      exec: jest.fn(async () => sudoAdmin),
    });
    const userModel = {
      findOne: jest.fn(() => ({ sort })),
    };
    const service = new PermissionBackfillService(userModel as never);

    await service.backfill();

    expect(userModel.findOne).toHaveBeenCalledWith();
    expect(sort).toHaveBeenCalledWith({ _id: 1 });
    expect(sudoAdmin.permissions).toEqual(
      expect.arrayContaining([
        Permission.Commands,
        Permission.AdminView,
        Permission.HostView,
        Permission.HostCreate,
        Permission.PaymentsRead,
        Permission.IntegrationsManage,
      ])
    );
    expect(sudoAdmin.save).toHaveBeenCalled();
  });

  it('does not rewrite the sudo admin when the new permissions are already present', async () => {
    const sudoAdmin = {
      permissions: [
        Permission.AdminView,
        Permission.HostView,
        Permission.HostCreate,
        Permission.PaymentsRead,
        Permission.IntegrationsManage,
      ],
      save: jest.fn(),
    };
    const userModel = {
      findOne: jest.fn(() => ({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn(async () => sudoAdmin),
        }),
      })),
    };
    const service = new PermissionBackfillService(userModel as never);

    await service.backfill();

    expect(sudoAdmin.save).not.toHaveBeenCalled();
  });

  it('does nothing when no users exist', async () => {
    const userModel = {
      findOne: jest.fn(() => ({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn(async () => null),
        }),
      })),
    };
    const service = new PermissionBackfillService(userModel as never);

    await expect(service.backfill()).resolves.toBeUndefined();
  });
});
