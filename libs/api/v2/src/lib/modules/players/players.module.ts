import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { GameServer, GameServerSchema } from '../servers/schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerSchema } from '../servers/schemas/game-server-player.schema';
import { GameServerTribe, GameServerTribeSchema } from '../servers/schemas/game-server-tribe.schema';
import { PlayersController } from './players.controller';
import { PlayersService } from './players.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GameServer.name, schema: GameServerSchema },
      { name: GameServerPlayer.name, schema: GameServerPlayerSchema },
      { name: GameServerTribe.name, schema: GameServerTribeSchema },
    ]),
  ],
  controllers: [PlayersController],
  providers: [PlayersService],
  exports: [PlayersService],
})
export class PlayersModule {}
