import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

import { GameServer } from './game-server.schema';

@Schema({ timestamps: true, collection: 'players' })
export class GameServerPlayer {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: GameServer.name, default: null })
  server: mongoose.Types.ObjectId | null;

  @Prop()
  clusterKey?: string;

  @Prop({ required: true })
  game: string;

  @Prop({ required: true })
  collectedAt: Date;

  @Prop()
  playerName?: string;

  @Prop()
  level?: number;

  @Prop()
  totalEngramPoints?: number;

  @Prop()
  characterName?: string;

  @Prop({ type: Number, default: null })
  tribeId: number | null;

  @Prop()
  eosId?: string;

  @Prop({ required: true })
  playerId: number;

  @Prop()
  steamId?: string;

  @Prop()
  fileCreated?: string;

  @Prop()
  fileUpdated?: string;
}

export type GameServerPlayerDocument = HydratedDocument<GameServerPlayer>;
export const GameServerPlayerSchema = SchemaFactory.createForClass(GameServerPlayer);
GameServerPlayerSchema.index(
  { server: 1, playerId: 1 },
  { unique: true, partialFilterExpression: { server: { $type: 'objectId' } } }
);
GameServerPlayerSchema.index(
  { clusterKey: 1, playerId: 1 },
  { unique: true, partialFilterExpression: { game: 'atlas' } }
);
GameServerPlayerSchema.index({ game: 1, fileUpdated: -1, _id: -1 });
