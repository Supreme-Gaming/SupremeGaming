import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApiCoreModule } from '@supremegaming/api/core';
import { PlayerEntity } from '@supremegaming/common/entities/v1';

import { GameServerPlayer, GameServerPlayerSchema } from '../servers/schemas/game-server-player.schema';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { DonationEvent, DonationEventSchema } from './schemas/donation-event.schema';
import { Donation, DonationSchema } from './schemas/donation.schema';

@Module({
  imports: [
    ApiCoreModule,
    MongooseModule.forFeature([
      { name: Donation.name, schema: DonationSchema },
      { name: DonationEvent.name, schema: DonationEventSchema },
      { name: GameServerPlayer.name, schema: GameServerPlayerSchema },
    ]),
    TypeOrmModule.forFeature([PlayerEntity], 'rewards'),
  ],
  providers: [PaymentsService],
  controllers: [PaymentsController],
})
export class PaymentsModule {}
