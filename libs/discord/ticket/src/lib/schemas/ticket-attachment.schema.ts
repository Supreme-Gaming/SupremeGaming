import { Schema, Types } from 'mongoose';

export interface TicketAttachment {
  message: Types.ObjectId;
  serverId: string;
  messageId: string;
  name: string;
  cdnUrl: string;
  proxyUrl: string;
  addedAt: Date;
  updatedAt: Date | null;
}

export const TicketAttachmentSchema = new Schema<TicketAttachment>(
  {
    message: { type: Schema.Types.ObjectId, required: true },
    serverId: { type: String, required: true },
    messageId: { type: String, required: true },
    name: { type: String, required: true },
    cdnUrl: { type: String, required: true },
    proxyUrl: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: null },
  },
  { collection: 'ticketAttachments', timestamps: false }
);

TicketAttachmentSchema.index({ message: 1 });
TicketAttachmentSchema.index({ serverId: 1, messageId: 1 });
