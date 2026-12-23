import { TicketStore } from '../ticket-store';
import { TicketServerConfiguration } from './discord-server-configuration.feature';

jest.mock('../ticket-store', () => ({
  TicketStore: {
    fromConnection: jest.fn(),
  },
}));

describe('TicketServerConfiguration', () => {
  const store = {
    loadConfiguration: jest.fn(),
    saveConfiguration: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (TicketStore.fromConnection as jest.Mock).mockReturnValue(store);
    store.saveConfiguration.mockResolvedValue(undefined);
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps in-memory defaults when TicketStore has no configuration', async () => {
    store.loadConfiguration.mockResolvedValue(null);

    const config = await new TicketServerConfiguration('guild-1').fetch();

    expect(store.loadConfiguration).toHaveBeenCalledWith('guild-1');
    expect(config.fromDb).toBe(false);
    expect(config.value.category).toBe('tickets');
  });

  it('loads stored configuration through TicketStore', async () => {
    store.loadConfiguration.mockResolvedValue({
      category: 'support',
      notifyRole: 'mods',
      sudoers: ['user-1'],
      notifiers: ['role-1'],
      templateMessage: 'hello',
      permissionOverrides: ['role-2'],
      logChannelId: 'chan-9',
    });

    const config = await new TicketServerConfiguration('guild-1').fetch();

    expect(config.fromDb).toBe(true);
    expect(config.value).toEqual(
      expect.objectContaining({
        category: 'support',
        notifyRole: 'mods',
        sudoers: ['user-1'],
        notifiers: ['role-1'],
        templateMessage: 'hello',
        permissionOverrides: ['role-2'],
        logChannelId: 'chan-9',
        serverId: 'guild-1',
      })
    );
  });

  it('saves configuration through TicketStore', async () => {
    const config = new TicketServerConfiguration('guild-1');

    config.updateFromModalData({ category: 'support', notifyRole: 'mods' });
    await config.save();

    expect(store.saveConfiguration).toHaveBeenCalledWith(
      'guild-1',
      expect.objectContaining({
        category: 'support',
        notifyRole: 'mods',
      })
    );
  });
});
