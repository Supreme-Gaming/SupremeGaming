import { TicketStore } from '../ticket-store';
import { TicketMessage } from './discord-ticket-message.feature';

jest.mock('../ticket-store', () => ({
  TicketStore: {
    fromConnection: jest.fn(),
  },
}));

jest.mock('./discord-ticket-message-attachment.feature', () => ({
  DiscordServerTicketMessageAttachment: jest.fn().mockImplementation(() => ({
    insert: jest.fn(),
  })),
}));

describe('TicketMessage', () => {
  const store = {
    createMessage: jest.fn(),
    markMessageEdited: jest.fn(),
    markMessageDeleted: jest.fn(),
  };

  const ticketMessage = {
    id: 'msg-1',
    cleanContent: 'hello',
    attachments: {
      map: (mapper: (attachment: unknown) => unknown) => [].map(mapper),
    },
    channel: { id: 'chan-1', name: 'ticket-0001' },
    guild: { id: 'guild-1' },
    author: { id: 'user-1', username: 'Ada', partial: false },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (TicketStore.fromConnection as jest.Mock).mockReturnValue(store);
    store.createMessage.mockResolvedValue({});
    store.markMessageEdited.mockResolvedValue(undefined);
    store.markMessageDeleted.mockResolvedValue(undefined);
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function flushMetadata(): Promise<void> {
    await Promise.resolve();
    await Promise.resolve();
  }

  it('creates a ticket message through TicketStore', async () => {
    const feature = new TicketMessage(ticketMessage as never, 'create');

    await flushMetadata();
    await feature.init();

    expect(store.createMessage).toHaveBeenCalledWith({
      serverId: 'guild-1',
      channelId: 'chan-1',
      createdBy: 'user-1',
      authorName: 'Ada',
      messageId: 'msg-1',
      content: 'hello',
    });
  });

  it('throws when a ticket message has no matching ticket', async () => {
    store.createMessage.mockRejectedValue(new Error('no matching ticket'));

    const feature = new TicketMessage(ticketMessage as never, 'create');

    await flushMetadata();
    await expect(feature.init()).rejects.toThrow('Error creating ticket message row.');
    expect(console.log).toHaveBeenCalled();
  });

  it('marks a ticket message edited through TicketStore', async () => {
    const feature = new TicketMessage(ticketMessage as never, 'edit');

    await flushMetadata();
    await feature.init();

    expect(store.markMessageEdited).toHaveBeenCalledWith('guild-1', 'msg-1', 'hello');
  });

  it('marks a ticket message deleted through TicketStore', async () => {
    const feature = new TicketMessage(ticketMessage as never, 'delete');

    await flushMetadata();
    await feature.init();

    expect(store.markMessageDeleted).toHaveBeenCalledWith('guild-1', 'msg-1');
  });
});
