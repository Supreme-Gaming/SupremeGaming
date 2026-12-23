import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ApiCoreModule } from '@supremegaming/api/core';

import { IntegrationsModule } from '../integrations/integrations.module';
import { GameServerPlayer, GameServerPlayerSchema } from '../servers/schemas/game-server-player.schema';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { DonationEvent, DonationEventSchema } from './schemas/donation-event.schema';
import { Donation, DonationSchema } from './schemas/donation.schema';

@Module({
  imports: [
    ApiCoreModule,
    IntegrationsModule,
    MongooseModule.forFeature([
      { name: Donation.name, schema: DonationSchema },
      { name: DonationEvent.name, schema: DonationEventSchema },
      { name: GameServerPlayer.name, schema: GameServerPlayerSchema },
    ]),
  ],
  providers: [PaymentsService],
  controllers: [PaymentsController],
})
export class PaymentsModule {}
