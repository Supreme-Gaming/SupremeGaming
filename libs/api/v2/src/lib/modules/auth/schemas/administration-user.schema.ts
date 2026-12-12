import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'users' })
export class AdministrationUser {
  @Prop()
  username?: string;

  @Prop()
  email?: string;

  @Prop()
  firstName?: string;

  @Prop()
  lastName?: string;

  @Prop({ type: [String], default: [] })
  permissions: string[];

  @Prop({ default: true })
  active: boolean;

  @Prop()
  lastIp?: string;
}

export type AdministrationUserDocument = HydratedDocument<AdministrationUser>;
export const AdministrationUserSchema = SchemaFactory.createForClass(AdministrationUser);
