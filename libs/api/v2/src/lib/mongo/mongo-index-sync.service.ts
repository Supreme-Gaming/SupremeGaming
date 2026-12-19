import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

import { syncMongoIndexes } from '@supremegaming/utilities/mongo';

/**
 * Make MongoDB indexes match the current schemas. Drops stale indexes and creates missing ones.
 */
@Injectable()
export class MongoIndexSyncService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MongoIndexSyncService.name);

  constructor(@InjectConnection() private readonly connection: Connection) { }

  public async onApplicationBootstrap(): Promise<void> {
    const dropped = await syncMongoIndexes(this.connection);

    if (dropped.length > 0) {
      this.logger.log(`Dropped stale indexes: ${dropped.join(', ')}`);
    }
  }
}
