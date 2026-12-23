import { Module, OnApplicationBootstrap } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { IntegrationsController } from './integrations.controller';
import { IntegrationsService } from './integrations.service';
import { Integration, IntegrationSchema } from './schemas/integration.schema';
import { ShopConnectionManager } from './shop-connection.manager';

@Module({
  imports: [MongooseModule.forFeature([{ name: Integration.name, schema: IntegrationSchema }])],
  controllers: [IntegrationsController],
  providers: [IntegrationsService, ShopConnectionManager],
  exports: [ShopConnectionManager],
})
export class IntegrationsModule implements OnApplicationBootstrap {
  constructor(private readonly shopConnectionManager: ShopConnectionManager) {}

  /** Opens stored donation shop connections after the application starts. */
  public async onApplicationBootstrap(): Promise<void> {
    await this.shopConnectionManager.connectAll();
  }
}
