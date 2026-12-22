import { TicketStore } from '../ticket-store';
import { Ticket } from './discord-tickets.feature';

jest.mock('../ticket-store', () => ({
  TicketStore: {
    fromConnection: jest.fn(),
  },
}));

describe('Ticket', () => {
  const store = {
    nextServerSequence: jest.fn(),
    createTicket: jest.fn(),
    closeTicket: jest.fn(),
    deleteTicket: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (TicketStore.fromConnection as jest.Mock).mockReturnValue(store);
    store.nextServerSequence.mockResolvedValue('3');
    store.createTicket.mockResolvedValue({});
    store.closeTicket.mockResolvedValue({ status: 'closed' });
    store.deleteTicket.mockResolvedValue(undefined);
  });

  it('loads the next server sequence from TicketStore', async () => {
    const ticket = new Ticket({
      guild: { id: 'guild-1' },
      user: { id: 'user-1' },
      channel: { id: 'chan-1', name: 'general' },
    } as never);

    await ticket.init();

    expect(store.nextServerSequence).toHaveBeenCalledWith('guild-1');
    expect(ticket.channelName).toBe('ticket-0003');
  });

  it('creates a ticket through TicketStore', async () => {
    const ticket = new Ticket({
      guild: { id: 'guild-1' },
      user: { id: 'user-1' },
      channel: { id: 'chan-1', name: 'general' },
    } as never);

    await ticket.init();
    ticket.channelId = 'chan-9';
    await ticket.create();

    expect(store.createTicket).toHaveBeenCalledWith(
      expect.objectContaining({
        serverId: 'guild-1',
        serverSequence: '3',
        createdBy: 'user-1',
        channelId: 'chan-9',
      })
    );
    expect(ticket.isCreated).toBe(true);
  });

  it('closes a ticket through TicketStore', async () => {
    const ticket = new Ticket({
      guild: { id: 'guild-1' },
      user: { id: 'user-1' },
      channel: { id: 'chan-1', name: 'ticket-0003' },
    } as never);

    await ticket.init();
    await ticket.close();

    expect(store.closeTicket).toHaveBeenCalledWith('guild-1', 'chan-1');
    expect(ticket.isClosed).toBe(true);
  });

  it('deletes a ticket through TicketStore', async () => {
    const ticket = new Ticket({
      guild: { id: 'guild-1' },
      user: { id: 'user-1' },
      channel: { id: 'chan-1', name: 'general' },
    } as never);

    await ticket.init();
    await ticket.delete();

    expect(store.deleteTicket).toHaveBeenCalledWith('guild-1', '3');
  });
});
