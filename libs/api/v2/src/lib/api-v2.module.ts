import { Module } from '@nestjs/common';

import { MongoIndexSyncService } from './mongo/mongo-index-sync.service';
import { HostsModule } from './modules/hosts/hosts.module';
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PlayersModule } from './modules/players/players.module';
import { ServersModule } from './modules/servers/servers.module';
import { TribesModule } from './modules/tribes/tribes.module';

@Module({
  imports: [HostsModule, ServersModule, PlayersModule, TribesModule, PaymentsModule, IntegrationsModule],
  providers: [MongoIndexSyncService],
})
export class ApiV2Module {}
