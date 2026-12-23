import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

@Schema({ timestamps: false, collection: 'donations' })
export class Donation {
  @Prop({ type: Number, default: null })
  added: number | null;

  @Prop({ type: Number, default: null })
  timeProcessed: number | null;

  @Prop({ type: String, default: null, unique: true })
  ppId: string | null;

  @Prop({ type: String, default: null })
  clientId: string | null;

  @Prop({ type: mongoose.Schema.Types.Mixed, default: null })
  orderDetails: unknown;

  @Prop({ type: mongoose.Schema.Types.Mixed, default: null })
  payer: unknown;

  @Prop({ type: String, default: null })
  total: string | null;

  @Prop({ type: String, default: null })
  processed: string | null;

  @Prop({ type: String, default: null })
  game: string | null;

  @Prop({ type: String, default: null })
  characterName: string | null;

  @Prop({ type: String, default: null })
  playerGuid: string | null;

  @Prop({ type: String, default: null })
  tribeName: string | null;

  @Prop({ type: String, default: null })
  tribeGuid: string | null;

  @Prop({ type: String, default: null })
  map: string | null;
}

export type DonationDocument = HydratedDocument<Donation>;
export const DonationSchema = SchemaFactory.createForClass(Donation);
