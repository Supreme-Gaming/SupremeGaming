import mongoose, { type Connection, type mongo } from 'mongoose';

import { syncMongoIndexes } from './sync-mongo-indexes';

const PLAYER_SERVER_INDEX = 'server_1_playerId_1';
const PLAYER_CLUSTER_INDEX = 'clusterKey_1_playerId_1';
const TRIBE_SERVER_INDEX = 'server_1_tribeId_1';
const TRIBE_CLUSTER_INDEX = 'clusterKey_1_tribeId_1';

const SERVER_OBJECT_ID_FILTER = { server: { $type: 'objectId' } };
const ATLAS_GAME_FILTER = { game: 'atlas' };

interface IndexSnapshot {
  name: string;
  key: mongo.IndexSpecification;
  unique: boolean;
  partialFilterExpression: unknown;
}

describe('syncMongoIndexes integration', () => {
  const dbName = `supremegaming_index_sync_test_${process.pid}`;
  let connection: Connection | undefined;

  beforeAll(async () => {
    connection = await connectToTestMongo(dbName);
    await connection.dropDatabase();
    await createLegacyUniqueIndexes(connection);
    registerCurrentSchemas(connection);
  }, 20000);

  afterAll(async () => {
    if (!connection) {
      return;
    }

    await connection.dropDatabase();
    await connection.close();
  });

  it('replaces legacy unique indexes with the current partial unique indexes', async () => {
    const liveConnection = requireConnection(connection);
    const dropped = await syncMongoIndexes(liveConnection);

    expect(dropped).toEqual(expect.arrayContaining([PLAYER_SERVER_INDEX, TRIBE_SERVER_INDEX]));

    const playerIndexes = await listIndexes(liveConnection, 'players');
    const tribeIndexes = await listIndexes(liveConnection, 'tribes');

    expectLegacyUniqueIndexGone(playerIndexes, PLAYER_SERVER_INDEX, { server: 1, playerId: 1 });
    expectLegacyUniqueIndexGone(tribeIndexes, TRIBE_SERVER_INDEX, { server: 1, tribeId: 1 });

    expectPartialUniqueIndex(playerIndexes, PLAYER_SERVER_INDEX, { server: 1, playerId: 1 }, SERVER_OBJECT_ID_FILTER);
    expectPartialUniqueIndex(playerIndexes, PLAYER_CLUSTER_INDEX, { clusterKey: 1, playerId: 1 }, ATLAS_GAME_FILTER);
    expectPartialUniqueIndex(tribeIndexes, TRIBE_SERVER_INDEX, { server: 1, tribeId: 1 }, SERVER_OBJECT_ID_FILTER);
    expectPartialUniqueIndex(tribeIndexes, TRIBE_CLUSTER_INDEX, { clusterKey: 1, tribeId: 1 }, ATLAS_GAME_FILTER);
  });

  it('drops nothing when indexes already match the schemas', async () => {
    const liveConnection = requireConnection(connection);
    const before = {
      players: snapshotIndexes(await listIndexes(liveConnection, 'players')),
      tribes: snapshotIndexes(await listIndexes(liveConnection, 'tribes')),
    };

    const dropped = await syncMongoIndexes(liveConnection);

    expect(dropped).toEqual([]);
    expect(snapshotIndexes(await listIndexes(liveConnection, 'players'))).toEqual(before.players);
    expect(snapshotIndexes(await listIndexes(liveConnection, 'tribes'))).toEqual(before.tribes);
  });
});

/** Connect with autoIndex disabled, or fail clearly when local MongoDB is down. */
async function connectToTestMongo(dbName: string): Promise<Connection> {
  const errors: string[] = [];

  for (const uri of mongoTestUris()) {
    try {
      return await mongoose
        .createConnection(uri, {
          dbName,
          autoIndex: false,
          serverSelectionTimeoutMS: 3000,
        })
        .asPromise();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${uri} (${message})`);
    }
  }

  throw new Error(
    `MongoDB is unreachable for utilities-mongo integration tests. Start local MongoDB (sg-mongo) on localhost:27017. Tried: ${errors.join('; ')}`
  );
}

function mongoTestUris(): string[] {
  const configured = process.env['MONGO_TEST_URI'];

  if (configured) {
    return [configured];
  }

  return [
    'mongodb://localhost:27017/?directConnection=true',
    'mongodb://host.docker.internal:27017/?directConnection=true',
  ];
}

/** Create the pre-partial unique indexes that production collections still have. */
async function createLegacyUniqueIndexes(connection: Connection): Promise<void> {
  const db = requireDb(connection);

  await db.collection('players').createIndex({ server: 1, playerId: 1 }, { unique: true, name: PLAYER_SERVER_INDEX });
  await db.collection('tribes').createIndex({ server: 1, tribeId: 1 }, { unique: true, name: TRIBE_SERVER_INDEX });
}

/** Register the current player and tribe index definitions without importing api-v2. */
function registerCurrentSchemas(connection: Connection): void {
  const playerSchema = new mongoose.Schema(
    {
      server: { type: mongoose.Schema.Types.ObjectId, default: null },
      clusterKey: String,
      game: { type: String, required: true },
      playerId: { type: Number, required: true },
    },
    { collection: 'players' }
  );
  playerSchema.index({ server: 1, playerId: 1 }, { unique: true, partialFilterExpression: SERVER_OBJECT_ID_FILTER });
  playerSchema.index({ clusterKey: 1, playerId: 1 }, { unique: true, partialFilterExpression: ATLAS_GAME_FILTER });

  const tribeSchema = new mongoose.Schema(
    {
      server: { type: mongoose.Schema.Types.ObjectId, default: null },
      clusterKey: String,
      game: { type: String, required: true },
      tribeId: { type: Number, required: true },
    },
    { collection: 'tribes' }
  );
  tribeSchema.index({ server: 1, tribeId: 1 }, { unique: true, partialFilterExpression: SERVER_OBJECT_ID_FILTER });
  tribeSchema.index({ clusterKey: 1, tribeId: 1 }, { unique: true, partialFilterExpression: ATLAS_GAME_FILTER });

  connection.model('GameServerPlayer', playerSchema);
  connection.model('GameServerTribe', tribeSchema);
}

async function listIndexes(connection: Connection, collectionName: string): Promise<mongo.IndexDescriptionInfo[]> {
  return requireDb(connection).collection(collectionName).indexes();
}

function snapshotIndexes(indexes: mongo.IndexDescriptionInfo[]): IndexSnapshot[] {
  return indexes
    .map((index) => ({
      name: index.name ?? '',
      key: index.key,
      unique: index.unique === true,
      partialFilterExpression: index.partialFilterExpression ?? null,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function expectLegacyUniqueIndexGone(
  indexes: mongo.IndexDescriptionInfo[],
  name: string,
  key: mongo.IndexSpecification
): void {
  const legacy = indexes.find(
    (index) =>
      index.name === name &&
      index.unique === true &&
      index.partialFilterExpression === undefined &&
      keysEqual(index.key, key)
  );

  expect(legacy).toBeUndefined();
}

function expectPartialUniqueIndex(
  indexes: mongo.IndexDescriptionInfo[],
  name: string,
  key: mongo.IndexSpecification,
  partialFilterExpression: Record<string, unknown>
): void {
  const index = indexes.find((candidate) => candidate.name === name);

  expect(index).toBeDefined();
  expect(index?.unique).toBe(true);
  expect(index?.key).toEqual(key);
  expect(index?.partialFilterExpression).toEqual(partialFilterExpression);
}

function keysEqual(left: mongo.IndexSpecification, right: mongo.IndexSpecification): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function requireConnection(connection: Connection | undefined): Connection {
  if (!connection) {
    throw new Error('MongoDB connection was not established for the integration test');
  }

  return connection;
}

function requireDb(connection: Connection): mongo.Db {
  if (!connection.db) {
    throw new Error('MongoDB database handle is missing on the integration test connection');
  }

  return connection.db;
}
