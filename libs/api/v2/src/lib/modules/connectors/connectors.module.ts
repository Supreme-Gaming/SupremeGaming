import { Module, OnApplicationBootstrap } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ConnectorsController } from './connectors.controller';
import { ConnectorsService } from './connectors.service';
import { Connector, ConnectorSchema } from './schemas/connector.schema';
import { ShopConnectionManager } from './shop-connection.manager';

@Module({
  imports: [MongooseModule.forFeature([{ name: Connector.name, schema: ConnectorSchema }])],
  controllers: [ConnectorsController],
  providers: [ConnectorsService, ShopConnectionManager],
  exports: [ShopConnectionManager],
})
export class ConnectorsModule implements OnApplicationBootstrap {
  constructor(private readonly shopConnectionManager: ShopConnectionManager) {}

  /** Opens stored donation shop connections after the application starts. */
  public async onApplicationBootstrap(): Promise<void> {
    await this.shopConnectionManager.connectAll();
  }
}
