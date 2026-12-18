import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { PlayersModule } from '../players/players.module';
import { GameServer, GameServerSchema } from '../servers/schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerSchema } from '../servers/schemas/game-server-player.schema';
import { GameServerTribe, GameServerTribeSchema } from '../servers/schemas/game-server-tribe.schema';
import { TribesController } from './tribes.controller';
import { TribesService } from './tribes.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GameServer.name, schema: GameServerSchema },
      { name: GameServerPlayer.name, schema: GameServerPlayerSchema },
      { name: GameServerTribe.name, schema: GameServerTribeSchema },
    ]),
    PlayersModule,
  ],
  controllers: [TribesController],
  providers: [TribesService],
})
export class TribesModule {}
