import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

import { DonationConnectorKey } from '@supremegaming/common/interfaces';

@Schema({ timestamps: true, collection: 'connectors' })
export class Connector {
  @Prop({ type: String, required: true, unique: true })
  key: DonationConnectorKey;

  @Prop({ type: String, required: true })
  type: 'mariadb';

  @Prop({ required: true })
  host: string;

  @Prop({ required: true })
  port: number;

  @Prop({ required: true })
  username: string;

  @Prop({ required: true })
  secretCiphertext: string;

  @Prop({ required: true })
  database: string;

  createdAt: Date;
  updatedAt: Date;
}

export type ConnectorDocument = HydratedDocument<Connector>;
export const ConnectorSchema = SchemaFactory.createForClass(Connector);
