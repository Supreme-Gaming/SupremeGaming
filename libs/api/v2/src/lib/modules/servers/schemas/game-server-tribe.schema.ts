import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

import { GameServer } from './game-server.schema';

@Schema({ timestamps: true, collection: 'tribes' })
export class GameServerTribe {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: GameServer.name, default: null })
  server: mongoose.Types.ObjectId | null;

  @Prop()
  clusterKey?: string;

  @Prop({ required: true })
  game: string;

  @Prop({ required: true })
  collectedAt: Date;

  @Prop()
  name?: string;

  @Prop()
  ownerId?: number;

  @Prop({ required: true })
  tribeId: number;

  @Prop({ type: [String], default: [] })
  tribeLogs: string[];

  @Prop({ type: [String], default: [] })
  tribeMemberNames: string[];

  @Prop()
  fileCreated?: string;

  @Prop()
  fileUpdated?: string;
}

export type GameServerTribeDocument = HydratedDocument<GameServerTribe>;
export const GameServerTribeSchema = SchemaFactory.createForClass(GameServerTribe);
export const TRIBE_WITHOUT_LOGS = { tribeLogs: 0 };

export function tribeKey(server: unknown, tribeId: number): string {
  return `${String(server)}:${tribeId}`;
}
GameServerTribeSchema.index(
  { server: 1, tribeId: 1 },
  { unique: true, partialFilterExpression: { server: { $type: 'objectId' } } }
);
GameServerTribeSchema.index(
  { clusterKey: 1, tribeId: 1 },
  { unique: true, partialFilterExpression: { game: 'atlas' } }
);
GameServerTribeSchema.index({ game: 1, fileUpdated: -1, _id: -1 });
