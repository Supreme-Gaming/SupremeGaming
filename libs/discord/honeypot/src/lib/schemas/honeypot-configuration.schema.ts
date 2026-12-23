import { Schema } from 'mongoose';

export interface HoneypotConfiguration {
  serverId: string;
  config: unknown;
  addedAt: Date;
  updatedAt: Date | null;
}

export const HoneypotConfigurationSchema = new Schema<HoneypotConfiguration>(
  {
    serverId: { type: String, required: true, unique: true },
    config: { type: Schema.Types.Mixed, required: true },
    addedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: null },
  },
  { collection: 'honeypotConfigurations', timestamps: false }
);
