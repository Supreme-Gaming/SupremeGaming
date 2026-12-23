import { Permission } from './permissions.enum';

describe('Permission', () => {
  it('includes admin.view, host.view, and host.create', () => {
    expect(Permission.AdminView).toBe('admin.view');
    expect(Permission.HostView).toBe('host.view');
    expect(Permission.HostCreate).toBe('host.create');
    expect(Permission.PaymentsRead).toBe('payments.read');
    expect(Permission.IntegrationsManage).toBe('integrations.manage');
    expect(Object.values(Permission)).toEqual(
      expect.arrayContaining(['admin.view', 'host.view', 'host.create', 'payments.read', 'integrations.manage'])
    );
  });
});
