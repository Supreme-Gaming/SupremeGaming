import mongoose, { type Connection, type Model } from 'mongoose';

import { TicketAttachment, TicketAttachmentSchema } from './schemas/ticket-attachment.schema';
import { TicketConfiguration, TicketConfigurationSchema } from './schemas/ticket-configuration.schema';
import { TicketMessage, TicketMessageSchema } from './schemas/ticket-message.schema';
import { Ticket, TicketSchema } from './schemas/ticket.schema';

export interface TicketStoreModels {
  tickets: Model<Ticket>;
  messages: Model<TicketMessage>;
  attachments: Model<TicketAttachment>;
  configurations: Model<TicketConfiguration>;
}

export interface CreateTicketInput {
  ticketId: string;
  serverId: string;
  serverSequence: string;
  createdBy: string;
  channelId: string;
}

export interface CreateMessageInput {
  serverId: string;
  channelId: string;
  createdBy: string;
  authorName: string;
  messageId: string;
  content: string;
}

export interface CreateAttachmentInput {
  name: string;
  cdnUrl: string;
  proxyUrl: string;
}

let connectedModels: TicketStoreModels | undefined;

/** Connect mongoose and bind ticket models to the discord_tickets database. */
export async function connectTicketMongo(uri: string): Promise<void> {
  if (!uri) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(uri);
  connectedModels = createTicketModels(mongoose.connection.useDb('discord_tickets'));

  await Promise.all([
    connectedModels.tickets.syncIndexes(),
    connectedModels.messages.syncIndexes(),
    connectedModels.attachments.syncIndexes(),
    connectedModels.configurations.syncIndexes(),
  ]);
}

export class TicketStore {
  public constructor(private readonly models: TicketStoreModels) {}

  public static fromModels(models: TicketStoreModels): TicketStore {
    return new TicketStore(models);
  }

  public static fromConnection(): TicketStore {
    if (!connectedModels) {
      throw new Error('Ticket Mongo connection is not initialized');
    }

    return new TicketStore(connectedModels);
  }

  public async createTicket(input: CreateTicketInput): Promise<Ticket> {
    return this.models.tickets.create({
      ...input,
      status: 'open',
      addedAt: new Date(),
      updatedAt: null,
    });
  }

  public async closeTicket(serverId: string, channelId: string): Promise<Ticket | null> {
    return this.models.tickets.findOneAndUpdate({ serverId, channelId }, { status: 'closed', updatedAt: new Date() });
  }

  public async deleteTicket(serverId: string, serverSequence: string): Promise<void> {
    await this.models.tickets.deleteOne({ serverId, serverSequence });
  }

  public async nextServerSequence(serverId: string): Promise<string> {
    const tickets = await this.models.tickets.find({ serverId });
    let maxSequence = 0;

    for (const ticket of tickets) {
      const sequence = Number(ticket.serverSequence);

      if (Number.isFinite(sequence) && sequence > maxSequence) {
        maxSequence = sequence;
      }
    }

    if (maxSequence === 0) {
      return '1';
    }

    return String(maxSequence + 1);
  }

  public async findTicketByChannel(serverId: string, channelId: string): Promise<Ticket | null> {
    return this.models.tickets.findOne({ serverId, channelId });
  }

  public async createMessage(input: CreateMessageInput): Promise<TicketMessage> {
    const ticket = await this.models.tickets.findOne({ serverId: input.serverId, channelId: input.channelId });

    if (!ticket) {
      throw new Error('no matching ticket');
    }

    return this.models.messages.create({
      ticket: ticket._id,
      serverId: input.serverId,
      createdBy: input.createdBy,
      authorName: input.authorName,
      messageId: input.messageId,
      content: input.content,
      edited: false,
      deleted: false,
      addedAt: new Date(),
      updatedAt: null,
    });
  }

  public async markMessageEdited(serverId: string, messageId: string, content: string): Promise<void> {
    await this.models.messages.updateOne(
      { serverId, messageId },
      { edited: true, content, updatedAt: new Date() }
    );
  }

  public async markMessageDeleted(serverId: string, messageId: string): Promise<void> {
    await this.models.messages.updateOne({ serverId, messageId }, { deleted: true, updatedAt: new Date() });
  }

  public async createAttachments(
    serverId: string,
    messageId: string,
    attachments: CreateAttachmentInput[]
  ): Promise<TicketAttachment[]> {
    const message = await this.models.messages.findOne({ serverId, messageId });

    if (!message) {
      throw new Error('no matching message');
    }

    return this.models.attachments.insertMany(
      attachments.map((attachment) => ({
        message: message._id,
        serverId,
        messageId,
        name: attachment.name,
        cdnUrl: attachment.cdnUrl,
        proxyUrl: attachment.proxyUrl,
        addedAt: new Date(),
        updatedAt: null,
      }))
    );
  }

  public async loadConfiguration(serverId: string): Promise<unknown | null> {
    const configuration = await this.models.configurations.findOne({ serverId });

    if (!configuration) {
      return null;
    }

    return configuration.config;
  }

  public async saveConfiguration(serverId: string, config: unknown): Promise<void> {
    await this.models.configurations.findOneAndUpdate(
      { serverId },
      { serverId, config, updatedAt: new Date() },
      { upsert: true, new: true }
    );
  }
}

function createTicketModels(connection: Connection): TicketStoreModels {
  return {
    tickets: connection.models['Ticket'] ?? connection.model<Ticket>('Ticket', TicketSchema),
    messages: connection.models['TicketMessage'] ?? connection.model<TicketMessage>('TicketMessage', TicketMessageSchema),
    attachments:
      connection.models['TicketAttachment'] ?? connection.model<TicketAttachment>('TicketAttachment', TicketAttachmentSchema),
    configurations:
      connection.models['TicketConfiguration'] ??
      connection.model<TicketConfiguration>('TicketConfiguration', TicketConfigurationSchema),
  };
}
