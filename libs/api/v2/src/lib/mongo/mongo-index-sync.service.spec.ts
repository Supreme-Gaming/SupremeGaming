import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';

import { MongoIndexSyncService } from './mongo-index-sync.service';

describe('MongoIndexSyncService', () => {
  const connection = {
    syncIndexes: jest.fn(),
  };

  let service: MongoIndexSyncService;

  beforeEach(async () => {
    jest.resetAllMocks();
    connection.syncIndexes.mockResolvedValue({});

    const module: TestingModule = await Test.createTestingModule({
      providers: [MongoIndexSyncService, { provide: getConnectionToken(), useValue: connection }],
    }).compile();

    service = module.get(MongoIndexSyncService);
  });

  it('syncs collection indexes to the current schemas on startup', async () => {
    await service.onApplicationBootstrap();

    expect(connection.syncIndexes).toHaveBeenCalledTimes(1);
  });

  it('fails startup when index sync fails', async () => {
    const error = new Error('index sync failed');
    connection.syncIndexes.mockRejectedValue(error);

    await expect(service.onApplicationBootstrap()).rejects.toBe(error);
  });
});
