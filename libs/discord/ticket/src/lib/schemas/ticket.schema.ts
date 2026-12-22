import { Schema } from 'mongoose';

export interface Ticket {
  ticketId: string;
  serverId: string;
  serverSequence: string;
  createdBy: string;
  channelId: string;
  status: string;
  addedAt: Date;
  updatedAt: Date | null;
}

export const TicketSchema = new Schema<Ticket>(
  {
    ticketId: { type: String, required: true },
    serverId: { type: String, required: true },
    serverSequence: { type: String, required: true },
    createdBy: { type: String, required: true },
    channelId: { type: String, required: true },
    status: { type: String, default: 'open' },
    addedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: null },
  },
  { collection: 'tickets', timestamps: false }
);

TicketSchema.index({ serverId: 1, ticketId: 1 }, { unique: true });
TicketSchema.index({ serverId: 1, channelId: 1 });
