import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

import { AdministrationUser } from './administration-user.schema';

@Schema({ timestamps: true, collection: 'user_links' })
export class UserLink {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: AdministrationUser.name, required: true, index: true })
  user: mongoose.Types.ObjectId;

  @Prop({ required: true })
  provider: string;

  @Prop({ required: true, unique: true })
  steamId: string;

  @Prop()
  steamName?: string;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  profile?: Record<string, any>;
}

export type UserLinkDocument = HydratedDocument<UserLink>;
export const UserLinkSchema = SchemaFactory.createForClass(UserLink);
