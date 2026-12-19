import { syncMongoIndexes, type MongoIndexSyncConnection } from './sync-mongo-indexes';

describe('syncMongoIndexes', () => {
  it('returns the stale index names dropped across models', async () => {
    const connection: MongoIndexSyncConnection = {
      syncIndexes: jest.fn().mockResolvedValue({
        GameServerPlayer: ['server_1_playerId_1'],
        GameServerTribe: ['server_1_tribeId_1'],
      }),
    };

    await expect(syncMongoIndexes(connection)).resolves.toEqual(['server_1_playerId_1', 'server_1_tribeId_1']);
    expect(connection.syncIndexes).toHaveBeenCalledTimes(1);
  });

  it('returns an empty list when every index already matches the schemas', async () => {
    const connection: MongoIndexSyncConnection = {
      syncIndexes: jest.fn().mockResolvedValue({
        GameServerPlayer: [],
        GameServerTribe: [],
      }),
    };

    await expect(syncMongoIndexes(connection)).resolves.toEqual([]);
  });

  it('throws when Mongoose index sync fails', async () => {
    const error = new Error('index sync failed');
    const connection: MongoIndexSyncConnection = {
      syncIndexes: jest.fn().mockRejectedValue(error),
    };

    await expect(syncMongoIndexes(connection)).rejects.toBe(error);
  });
});
