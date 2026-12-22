import { mongo } from 'mongoose';

export interface DonationRow {
  Id: number;
  Guid: string;
  Added: number | string | null;
  TimeProcessed: number | string | null;
  PpId: string | null;
  ClientId: string | null;
  OrderDetails: string | null;
  Payer: string | null;
  Total: string | null;
  Processed: string | null;
  Game: string | null;
  CharacterName: string | null;
  PlayerGuid: string | null;
  TribeName: string | null;
  TribeGuid: string | null;
  Map: string | null;
}

export interface DonationDocument {
  _id: mongo.ObjectId;
  added: number | null;
  timeProcessed: number | null;
  ppId: string | null;
  clientId: string | null;
  orderDetails: unknown;
  payer: unknown;
  total: string | null;
  processed: string | null;
  game: string | null;
  characterName: string | null;
  playerGuid: string | null;
  tribeName: string | null;
  tribeGuid: string | null;
  map: string | null;
}

export function parseJsonColumn(value: unknown, columnName: string): unknown {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'object') {
    return value;
  }

  if (typeof value !== 'string') {
    throw new Error(`${columnName} is not valid JSON`);
  }

  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${columnName} is not valid JSON`);
  }
}

/** Convert MySQL bigint epoch values to numbers; null stays null. */
function asEpochMilliseconds(value: number | string | null, columnName: string): number | null {
  if (value === null) {
    return null;
  }

  const numeric = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(numeric)) {
    throw new Error(`${columnName} is not a finite number`);
  }

  return numeric;
}

export function mapDonation(row: DonationRow): DonationDocument {
  return {
    _id: new mongo.ObjectId(),
    added: asEpochMilliseconds(row.Added, 'Added'),
    timeProcessed: asEpochMilliseconds(row.TimeProcessed, 'TimeProcessed'),
    ppId: row.PpId,
    clientId: row.ClientId,
    orderDetails: parseJsonColumn(row.OrderDetails, 'OrderDetails'),
    payer: parseJsonColumn(row.Payer, 'Payer'),
    total: row.Total,
    processed: row.Processed,
    game: row.Game,
    characterName: row.CharacterName,
    playerGuid: row.PlayerGuid,
    tribeName: row.TribeName,
    tribeGuid: row.TribeGuid,
    map: row.Map,
  };
}

export interface TicketRow {
  id: number;
  ticketId: string;
  serverId: string | number;
  serverSequence: string | number;
  createdBy: string | number;
  channelId: string | number;
  status: string;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface TicketMessageRow {
  id: number;
  serverId: string | number;
  ticketId: string;
  createdBy: string | number;
  authorName: string;
  messageId: string | number;
  content: string;
  edited: number | boolean;
  deleted: number | boolean;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface TicketAttachmentRow {
  id: number;
  serverId: string | number;
  messageId: string | number;
  name: string;
  cdnUrl: string;
  proxyUrl: string;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface ConfigRow {
  id: number;
  serverId: string | number;
  config: string | object;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface TicketDocument {
  _id: mongo.ObjectId;
  ticketId: string;
  serverId: string;
  serverSequence: string;
  createdBy: string;
  channelId: string;
  status: string;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface PendingTicketMessage {
  _id: mongo.ObjectId;
  serverId: string;
  ticketId: string;
  createdBy: string;
  authorName: string;
  messageId: string;
  content: string;
  edited: boolean;
  deleted: boolean;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface TicketMessageDocument {
  _id: mongo.ObjectId;
  ticket: mongo.ObjectId;
  serverId: string;
  createdBy: string;
  authorName: string;
  messageId: string;
  content: string;
  edited: boolean;
  deleted: boolean;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface PendingTicketAttachment {
  _id: mongo.ObjectId;
  serverId: string;
  messageId: string;
  name: string;
  cdnUrl: string;
  proxyUrl: string;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface TicketAttachmentDocument {
  _id: mongo.ObjectId;
  message: mongo.ObjectId;
  serverId: string;
  messageId: string;
  name: string;
  cdnUrl: string;
  proxyUrl: string;
  addedAt: Date;
  updatedAt: Date | null;
}

export interface ConfigDocument {
  _id: mongo.ObjectId;
  serverId: string;
  config: unknown;
  addedAt: Date;
  updatedAt: Date | null;
}

export function asSnowflake(value: string | number): string {
  return String(value);
}

export function parentKey(serverId: string, childId: string): string {
  return `${serverId}:${childId}`;
}

function asBoolean(value: number | boolean): boolean {
  return value === true || value === 1;
}

export function mapTicket(row: TicketRow): TicketDocument {
  return {
    _id: new mongo.ObjectId(),
    ticketId: row.ticketId,
    serverId: asSnowflake(row.serverId),
    serverSequence: asSnowflake(row.serverSequence),
    createdBy: asSnowflake(row.createdBy),
    channelId: asSnowflake(row.channelId),
    status: row.status,
    addedAt: row.addedAt,
    updatedAt: row.updatedAt,
  };
}

export function mapTicketMessage(row: TicketMessageRow): PendingTicketMessage {
  return {
    _id: new mongo.ObjectId(),
    serverId: asSnowflake(row.serverId),
    ticketId: row.ticketId,
    createdBy: asSnowflake(row.createdBy),
    authorName: row.authorName,
    messageId: asSnowflake(row.messageId),
    content: row.content,
    edited: asBoolean(row.edited),
    deleted: asBoolean(row.deleted),
    addedAt: row.addedAt,
    updatedAt: row.updatedAt,
  };
}

export function mapTicketAttachment(row: TicketAttachmentRow): PendingTicketAttachment {
  return {
    _id: new mongo.ObjectId(),
    serverId: asSnowflake(row.serverId),
    messageId: asSnowflake(row.messageId),
    name: row.name,
    cdnUrl: row.cdnUrl,
    proxyUrl: row.proxyUrl,
    addedAt: row.addedAt,
    updatedAt: row.updatedAt,
  };
}

export function mapTicketConfiguration(row: ConfigRow): ConfigDocument {
  return {
    _id: new mongo.ObjectId(),
    serverId: asSnowflake(row.serverId),
    config: parseJsonColumn(row.config, 'config'),
    addedAt: row.addedAt,
    updatedAt: row.updatedAt,
  };
}

export function mapHoneypotConfiguration(row: ConfigRow): ConfigDocument {
  return mapTicketConfiguration(row);
}

export function resolveTicketMessages(
  messages: PendingTicketMessage[],
  tickets: TicketDocument[]
): TicketMessageDocument[] {
  const ticketsByKey = new Map(tickets.map((ticket) => [parentKey(ticket.serverId, ticket.ticketId), ticket._id]));

  return messages.map((message) => {
    const ticket = ticketsByKey.get(parentKey(message.serverId, message.ticketId));

    if (!ticket) {
      throw new Error(
        `ticket message ${message.serverId}/${message.messageId} has no matching ticket ${message.ticketId}`
      );
    }

    return {
      _id: message._id,
      ticket,
      serverId: message.serverId,
      createdBy: message.createdBy,
      authorName: message.authorName,
      messageId: message.messageId,
      content: message.content,
      edited: message.edited,
      deleted: message.deleted,
      addedAt: message.addedAt,
      updatedAt: message.updatedAt,
    };
  });
}

export function resolveTicketAttachments(
  attachments: PendingTicketAttachment[],
  messages: TicketMessageDocument[]
): TicketAttachmentDocument[] {
  const messagesByKey = new Map(
    messages.map((message) => [parentKey(message.serverId, message.messageId), message._id])
  );

  return attachments.map((attachment) => {
    const message = messagesByKey.get(parentKey(attachment.serverId, attachment.messageId));

    if (!message) {
      throw new Error(
        `ticket attachment ${attachment.serverId}/${attachment.messageId} has no matching message`
      );
    }

    return {
      _id: attachment._id,
      message,
      serverId: attachment.serverId,
      messageId: attachment.messageId,
      name: attachment.name,
      cdnUrl: attachment.cdnUrl,
      proxyUrl: attachment.proxyUrl,
      addedAt: attachment.addedAt,
      updatedAt: attachment.updatedAt,
    };
  });
}
