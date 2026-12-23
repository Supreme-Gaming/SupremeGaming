import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

import { DonationIntegrationKey } from '@supremegaming/common/interfaces';

@Schema({ timestamps: true, collection: 'integrations' })
export class Integration {
  @Prop({ type: String, required: true, unique: true })
  key: DonationIntegrationKey;

  @Prop({ type: String, required: true })
  type: 'mariadb';

  @Prop({ required: true })
  host: string;

  @Prop({ required: true })
  port: number;

  @Prop({ required: true })
  username: string;

  @Prop({ required: true })
  passwordEncrypted: string;

  @Prop({ required: true })
  database: string;

  createdAt: Date;
  updatedAt: Date;
}

export type IntegrationDocument = HydratedDocument<Integration>;
export const IntegrationSchema = SchemaFactory.createForClass(Integration);
