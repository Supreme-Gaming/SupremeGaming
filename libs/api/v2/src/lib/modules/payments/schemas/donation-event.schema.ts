import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'events' })
export class DonationEvent {
  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  performedBy: string;

  @Prop({ type: mongoose.Schema.Types.Mixed, required: true })
  details: Record<string, unknown>;

  @Prop({ required: true })
  ref: string;
}

export type DonationEventDocument = HydratedDocument<DonationEvent>;
export const DonationEventSchema = SchemaFactory.createForClass(DonationEvent);
DonationEventSchema.index({ ref: 1 });
