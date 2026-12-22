import { ChannelType } from 'discord.js';

import { connectTicketMongo, TicketStore } from './ticket-store';
import { TicketClient } from './discord-ticket';

jest.mock('./ticket-store', () => ({
  connectTicketMongo: jest.fn(),
  TicketStore: {
    fromConnection: jest.fn(),
  },
}));

const connectTicketMongoMock = connectTicketMongo as jest.MockedFunction<typeof connectTicketMongo>;
const fromConnectionMock = TicketStore.fromConnection as jest.MockedFunction<typeof TicketStore.fromConnection>;

describe('TicketClient', () => {
  const originalMongoUri = process.env.MONGO_URI;
  let exitSpy: jest.SpyInstance;
  const store = {
    loadConfiguration: jest.fn(),
    nextServerSequence: jest.fn(),
    createTicket: jest.fn(),
    createMessage: jest.fn(),
    deleteTicket: jest.fn(),
  };

  beforeEach(() => {
    connectTicketMongoMock.mockReset();
    connectTicketMongoMock.mockResolvedValue(undefined);
    fromConnectionMock.mockReset();
    fromConnectionMock.mockReturnValue(store as never);
    store.loadConfiguration.mockReset();
    store.nextServerSequence.mockReset();
    store.createTicket.mockReset();
    store.createMessage.mockReset();
    store.deleteTicket.mockReset();
    store.loadConfiguration.mockResolvedValue({
      category: 'tickets',
      notifyRole: 'admin',
      sudoers: [],
      notifiers: [],
      templateMessage: '',
      permissionOverrides: [],
      logChannelId: '',
    });
    store.nextServerSequence.mockResolvedValue('1');
    store.createTicket.mockResolvedValue({});
    store.createMessage.mockResolvedValue({});
    store.deleteTicket.mockResolvedValue(undefined);
    process.env.MONGO_URI = 'mongodb://localhost:27017/supremegaming';
    exitSpy = jest.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    process.env.MONGO_URI = originalMongoUri;
    jest.restoreAllMocks();
  });

  it('connects with MONGO_URI', async () => {
    const client = new TicketClient();

    await client.connect();

    expect(connectTicketMongoMock).toHaveBeenCalledWith('mongodb://localhost:27017/supremegaming');
  });

  it('exits the process when Mongo connection fails', async () => {
    connectTicketMongoMock.mockRejectedValue(new Error('MONGO_URI is required'));

    const client = new TicketClient();

    await client.connect();

    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it('writes the ticket before channel messages are stored', async () => {
    const order: string[] = [];
    store.createTicket.mockImplementation(async () => {
      order.push('createTicket');
      return {};
    });

    const ticketChannel = {
      id: 'ticket-channel-1',
      send: jest.fn(async () => {
        order.push('channelSend');
        return {};
      }),
    };

    const client = new TicketClient();
    await client.connect();

    await client.clientOnInteractionCreate({
      isButton: () => false,
      isCommand: () => true,
      isModalSubmit: () => false,
      isRoleSelectMenu: () => false,
      isChannelSelectMenu: () => false,
      isMentionableSelectMenu: () => false,
      isUserSelectMenu: () => false,
      commandName: 'ticket',
      options: {
        get: () => ({ value: 'new' }),
      },
      channel: { name: 'general', id: 'general-1' },
      user: { id: 'user-1' },
      guild: {
        id: 'guild-1',
        channels: {
          cache: {
            find: (predicate: (channel: { name: string; type: ChannelType }) => boolean) => {
              const category = { name: 'tickets', type: ChannelType.GuildCategory };
              return predicate(category) ? category : undefined;
            },
          },
          create: jest.fn().mockResolvedValue(ticketChannel),
        },
        roles: {
          cache: {
            find: (predicate: (role: { name: string; id: string }) => boolean) => {
              const roles = [
                { name: '@everyone', id: 'everyone-1' },
                { name: 'admin', id: 'admin-1' },
              ];
              return roles.find(predicate);
            },
          },
        },
      },
      reply: jest.fn().mockResolvedValue(undefined),
    } as never);

    expect(store.createTicket).toHaveBeenCalled();
    expect(ticketChannel.send).toHaveBeenCalled();
    expect(order.indexOf('createTicket')).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('createTicket')).toBeLessThan(order.indexOf('channelSend'));
  });

  it('does not leave a message-create failure as an unhandled rejection', async () => {
    store.createMessage.mockRejectedValue(new Error('no matching ticket'));

    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    try {
      const client = new TicketClient();
      await client.connect();

      const result = client.clientOnMessageCreate({
        id: 'msg-1',
        cleanContent: 'hello',
        attachments: {
          map: (mapper: (attachment: unknown) => unknown) => [].map(mapper),
        },
        channel: { id: 'chan-1', name: 'ticket-0001' },
        guild: { id: 'guild-1' },
        author: { id: 'user-1', username: 'Ada', partial: false },
      } as never);

      await Promise.resolve(result);
      await new Promise((resolve) => setImmediate(resolve));
      await new Promise((resolve) => setImmediate(resolve));

      expect(unhandled).toEqual([]);
      expect(console.log).toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});
