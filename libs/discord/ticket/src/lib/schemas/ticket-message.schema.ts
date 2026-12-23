import { Schema, Types } from 'mongoose';

export interface TicketMessage {
  ticket: Types.ObjectId;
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

export const TicketMessageSchema = new Schema<TicketMessage>(
  {
    ticket: { type: Schema.Types.ObjectId, required: true },
    serverId: { type: String, required: true },
    createdBy: { type: String, required: true },
    authorName: { type: String, required: true },
    messageId: { type: String, required: true },
    content: { type: String, default: '' },
    edited: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
    addedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: null },
  },
  { collection: 'ticketMessages', timestamps: false }
);

TicketMessageSchema.index({ ticket: 1 });
TicketMessageSchema.index({ serverId: 1, messageId: 1 });
