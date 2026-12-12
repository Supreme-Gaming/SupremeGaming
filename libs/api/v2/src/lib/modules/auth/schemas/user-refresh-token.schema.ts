import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'user_refresh_tokens' })
export class UserRefreshToken {
  @Prop({ required: true, unique: true, index: true })
  tokenHash: string;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop({ default: false })
  revoked: boolean;
}

export type UserRefreshTokenDocument = HydratedDocument<UserRefreshToken>;
export const UserRefreshTokenSchema = SchemaFactory.createForClass(UserRefreshToken);
