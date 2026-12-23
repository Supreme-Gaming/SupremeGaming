import mongoose, { Types } from 'mongoose';

import { TicketAttachmentSchema } from './schemas/ticket-attachment.schema';
import { TicketConfigurationSchema } from './schemas/ticket-configuration.schema';
import { TicketMessageSchema } from './schemas/ticket-message.schema';
import { TicketSchema } from './schemas/ticket.schema';
import { connectTicketMongo, TicketStore } from './ticket-store';

describe('ticket schemas', () => {
  it('stores tickets without timestamps and with the spec indexes', () => {
    expect(TicketSchema.get('collection')).toBe('tickets');
    expect(TicketSchema.get('timestamps')).toBeFalsy();
    expect(TicketSchema.path('serverId').instance).toBe('String');
    expect(TicketSchema.path('channelId').instance).toBe('String');
    expect(TicketSchema.indexes()).toEqual(
      expect.arrayContaining([
        [{ serverId: 1, ticketId: 1 }, expect.objectContaining({ unique: true })],
        [{ serverId: 1, channelId: 1 }, expect.any(Object)],
      ])
    );
  });

  it('stores messages with a parent ticket ObjectId and a non-unique server message index', () => {
    expect(TicketMessageSchema.get('collection')).toBe('ticketMessages');
    expect(TicketMessageSchema.get('timestamps')).toBeFalsy();
    expect(TicketMessageSchema.path('ticket').instance).toBe('ObjectId');
    expect(TicketMessageSchema.path('messageId').instance).toBe('String');
    expect(TicketMessageSchema.indexes()).toEqual(
      expect.arrayContaining([
        [{ ticket: 1 }, expect.any(Object)],
        [{ serverId: 1, messageId: 1 }, expect.not.objectContaining({ unique: true })],
      ])
    );
  });

  it('stores attachments with a parent message ObjectId', () => {
    expect(TicketAttachmentSchema.get('collection')).toBe('ticketAttachments');
    expect(TicketAttachmentSchema.get('timestamps')).toBeFalsy();
    expect(TicketAttachmentSchema.path('message').instance).toBe('ObjectId');
    expect(TicketAttachmentSchema.indexes()).toEqual(
      expect.arrayContaining([
        [{ message: 1 }, expect.any(Object)],
        [{ serverId: 1, messageId: 1 }, expect.any(Object)],
      ])
    );
  });

  it('stores ticket configurations with a unique serverId', () => {
    expect(TicketConfigurationSchema.get('collection')).toBe('ticketConfigurations');
    expect(TicketConfigurationSchema.get('timestamps')).toBeFalsy();
    expect(TicketConfigurationSchema.path('serverId').options.unique).toBe(true);
  });

  it('allows empty message content', async () => {
    const TicketMessageModel =
      mongoose.models['TicketMessageEmptyContent'] ??
      mongoose.model('TicketMessageEmptyContent', TicketMessageSchema);

    const message = new TicketMessageModel({
      ticket: new Types.ObjectId(),
      serverId: '1',
      createdBy: '2',
      authorName: 'Ada',
      messageId: '3',
      content: '',
    });

    await expect(message.validate()).resolves.toBeUndefined();
  });
});

describe('connectTicketMongo', () => {
  it('throws when MONGO_URI is missing', async () => {
    await expect(connectTicketMongo('')).rejects.toThrow('MONGO_URI is required');
  });
});

describe('TicketStore', () => {
  it('stores a new message with the parent ticket ObjectId', async () => {
    const ticketId = new Types.ObjectId();
    const tickets = { findOne: jest.fn().mockResolvedValue({ _id: ticketId, ticketId: 't-1' }) };
    const messages = { create: jest.fn().mockResolvedValue({}) };
    const store = TicketStore.fromModels({ tickets, messages, attachments: {}, configurations: {} } as never);

    await store.createMessage({
      serverId: '1',
      channelId: '2',
      createdBy: '3',
      authorName: 'Ada',
      messageId: '4',
      content: 'hello',
    });

    expect(tickets.findOne).toHaveBeenCalledWith({ serverId: '1', channelId: '2' });
    expect(messages.create).toHaveBeenCalledWith(expect.objectContaining({ ticket: ticketId, messageId: '4' }));
  });

  it('throws when a message has no matching ticket', async () => {
    const store = TicketStore.fromModels({
      tickets: { findOne: jest.fn().mockResolvedValue(null) },
      messages: { create: jest.fn() },
      attachments: {},
      configurations: {},
    } as never);

    await expect(
      store.createMessage({
        serverId: '1',
        channelId: '2',
        createdBy: '3',
        authorName: 'Ada',
        messageId: '4',
        content: 'hello',
      })
    ).rejects.toThrow('no matching ticket');
  });

  it('stores a new attachment with the parent message ObjectId', async () => {
    const messageId = new Types.ObjectId();
    const messages = { findOne: jest.fn().mockResolvedValue({ _id: messageId }) };
    const attachments = { insertMany: jest.fn().mockResolvedValue([]) };
    const store = TicketStore.fromModels({ tickets: {}, messages, attachments, configurations: {} } as never);

    await store.createAttachments('1', '4', [{ name: 'a.png', cdnUrl: 'cdn', proxyUrl: 'proxy' }]);

    expect(messages.findOne).toHaveBeenCalledWith({ serverId: '1', messageId: '4' });
    expect(attachments.insertMany).toHaveBeenCalledWith([
      expect.objectContaining({ message: messageId, messageId: '4' }),
    ]);
  });

  it('throws when an attachment has no matching message', async () => {
    const store = TicketStore.fromModels({
      tickets: {},
      messages: { findOne: jest.fn().mockResolvedValue(null) },
      attachments: { insertMany: jest.fn() },
      configurations: {},
    } as never);

    await expect(store.createAttachments('1', '4', [{ name: 'a.png', cdnUrl: 'cdn', proxyUrl: 'proxy' }])).rejects.toThrow(
      'no matching message'
    );
  });

  it('returns the next numeric server sequence as a string', async () => {
    const tickets = {
      find: jest.fn().mockResolvedValue([{ serverSequence: '2' }, { serverSequence: '10' }, { serverSequence: '9' }]),
    };
    const store = TicketStore.fromModels({ tickets, messages: {}, attachments: {}, configurations: {} } as never);

    await expect(store.nextServerSequence('1')).resolves.toBe('11');
    expect(tickets.find).toHaveBeenCalledWith({ serverId: '1' });
  });

  it('returns 1 when the server has no tickets', async () => {
    const tickets = { find: jest.fn().mockResolvedValue([]) };
    const store = TicketStore.fromModels({ tickets, messages: {}, attachments: {}, configurations: {} } as never);

    await expect(store.nextServerSequence('1')).resolves.toBe('1');
  });

  it('creates a ticket with open status', async () => {
    const tickets = { create: jest.fn().mockResolvedValue({}) };
    const store = TicketStore.fromModels({ tickets, messages: {}, attachments: {}, configurations: {} } as never);

    await store.createTicket({
      ticketId: 't-1',
      serverId: '1',
      serverSequence: '3',
      createdBy: '4',
      channelId: '5',
    });

    expect(tickets.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ticketId: 't-1',
        serverId: '1',
        serverSequence: '3',
        createdBy: '4',
        channelId: '5',
        status: 'open',
      })
    );
  });

  it('closes a ticket by server and channel', async () => {
    const tickets = { findOneAndUpdate: jest.fn().mockResolvedValue({}) };
    const store = TicketStore.fromModels({ tickets, messages: {}, attachments: {}, configurations: {} } as never);

    await store.closeTicket('1', '2');

    expect(tickets.findOneAndUpdate).toHaveBeenCalledWith(
      { serverId: '1', channelId: '2' },
      expect.objectContaining({ status: 'closed' })
    );
  });

  it('deletes a ticket by server and sequence', async () => {
    const tickets = { deleteOne: jest.fn().mockResolvedValue({}) };
    const store = TicketStore.fromModels({ tickets, messages: {}, attachments: {}, configurations: {} } as never);

    await store.deleteTicket('1', '3');

    expect(tickets.deleteOne).toHaveBeenCalledWith({ serverId: '1', serverSequence: '3' });
  });

  it('finds a ticket by server and channel', async () => {
    const ticket = { ticketId: 't-1' };
    const tickets = { findOne: jest.fn().mockResolvedValue(ticket) };
    const store = TicketStore.fromModels({ tickets, messages: {}, attachments: {}, configurations: {} } as never);

    await expect(store.findTicketByChannel('1', '2')).resolves.toBe(ticket);
    expect(tickets.findOne).toHaveBeenCalledWith({ serverId: '1', channelId: '2' });
  });

  it('marks a message edited and updates content', async () => {
    const messages = { updateOne: jest.fn().mockResolvedValue({}) };
    const store = TicketStore.fromModels({ tickets: {}, messages, attachments: {}, configurations: {} } as never);

    await store.markMessageEdited('1', '4', 'edited');

    expect(messages.updateOne).toHaveBeenCalledWith(
      { serverId: '1', messageId: '4' },
      expect.objectContaining({ edited: true, content: 'edited' })
    );
  });

  it('marks a message deleted', async () => {
    const messages = { updateOne: jest.fn().mockResolvedValue({}) };
    const store = TicketStore.fromModels({ tickets: {}, messages, attachments: {}, configurations: {} } as never);

    await store.markMessageDeleted('1', '4');

    expect(messages.updateOne).toHaveBeenCalledWith(
      { serverId: '1', messageId: '4' },
      expect.objectContaining({ deleted: true })
    );
  });

  it('loads configuration by serverId', async () => {
    const configurations = { findOne: jest.fn().mockResolvedValue({ serverId: '1', config: { category: 'tickets' } }) };
    const store = TicketStore.fromModels({ tickets: {}, messages: {}, attachments: {}, configurations } as never);

    await expect(store.loadConfiguration('1')).resolves.toEqual({ category: 'tickets' });
    expect(configurations.findOne).toHaveBeenCalledWith({ serverId: '1' });
  });

  it('returns null when the server has no configuration', async () => {
    const configurations = { findOne: jest.fn().mockResolvedValue(null) };
    const store = TicketStore.fromModels({ tickets: {}, messages: {}, attachments: {}, configurations } as never);

    await expect(store.loadConfiguration('missing')).resolves.toBeNull();
  });

  it('upserts configuration by serverId', async () => {
    const configurations = { findOneAndUpdate: jest.fn().mockResolvedValue({}) };
    const store = TicketStore.fromModels({ tickets: {}, messages: {}, attachments: {}, configurations } as never);

    await store.saveConfiguration('1', { category: 'tickets' });

    expect(configurations.findOneAndUpdate).toHaveBeenCalledWith(
      { serverId: '1' },
      expect.objectContaining({ serverId: '1', config: { category: 'tickets' } }),
      { upsert: true, new: true }
    );
  });
});

