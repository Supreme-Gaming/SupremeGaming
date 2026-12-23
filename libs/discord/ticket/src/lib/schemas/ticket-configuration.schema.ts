import { Schema } from 'mongoose';

export interface TicketConfiguration {
  serverId: string;
  config: unknown;
  addedAt: Date;
  updatedAt: Date | null;
}

export const TicketConfigurationSchema = new Schema<TicketConfiguration>(
  {
    serverId: { type: String, required: true, unique: true },
    config: { type: Schema.Types.Mixed, required: true },
    addedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: null },
  },
  { collection: 'ticketConfigurations', timestamps: false }
);
