import mongoose from 'mongoose';

const INSERT_BATCH_SIZE = 1000;

export const TARGET_COLLECTIONS = {
  donations: 'donations',
  tickets: 'tickets',
  ticketMessages: 'ticketMessages',
  ticketAttachments: 'ticketAttachments',
  ticketConfigurations: 'ticketConfigurations',
  honeypotConfigurations: 'honeypotConfigurations',
} as const;

async function insertInBatches(collection: mongoose.mongo.Collection, documents: object[]): Promise<void> {
  for (let index = 0; index < documents.length; index += INSERT_BATCH_SIZE) {
    const batch = documents.slice(index, index + INSERT_BATCH_SIZE);

    if (batch.length > 0) {
      await collection.insertMany(batch, { ordered: true });
    }
  }
}

async function dropIfExists(db: mongoose.mongo.Db, name: string): Promise<void> {
  const collections = await db.listCollections({ name }).toArray();

  if (collections.length > 0) {
    await db.dropCollection(name);
  }
}

export async function writeMongoCollections(
  mongoUri: string,
  documents: {
    donations: object[];
    tickets: object[];
    ticketMessages: object[];
    ticketAttachments: object[];
    ticketConfigurations: object[];
    honeypotConfigurations: object[];
  }
): Promise<Record<string, number>> {
  await mongoose.connect(mongoUri);

  try {
    const mainDb = mongoose.connection.db;
    const discordDb = mongoose.connection.useDb('discord_tickets').db;

    if (!mainDb || !discordDb) {
      throw new Error('Mongo database handle is unavailable');
    }

    await dropIfExists(mainDb, TARGET_COLLECTIONS.donations);
    await dropIfExists(discordDb, TARGET_COLLECTIONS.tickets);
    await dropIfExists(discordDb, TARGET_COLLECTIONS.ticketMessages);
    await dropIfExists(discordDb, TARGET_COLLECTIONS.ticketAttachments);
    await dropIfExists(discordDb, TARGET_COLLECTIONS.ticketConfigurations);
    await dropIfExists(discordDb, TARGET_COLLECTIONS.honeypotConfigurations);

    await insertInBatches(mainDb.collection(TARGET_COLLECTIONS.donations), documents.donations);
    await insertInBatches(discordDb.collection(TARGET_COLLECTIONS.tickets), documents.tickets);
    await insertInBatches(discordDb.collection(TARGET_COLLECTIONS.ticketMessages), documents.ticketMessages);
    await insertInBatches(discordDb.collection(TARGET_COLLECTIONS.ticketAttachments), documents.ticketAttachments);
    await insertInBatches(discordDb.collection(TARGET_COLLECTIONS.ticketConfigurations), documents.ticketConfigurations);
    await insertInBatches(
      discordDb.collection(TARGET_COLLECTIONS.honeypotConfigurations),
      documents.honeypotConfigurations
    );

    return {
      donations: await mainDb.collection(TARGET_COLLECTIONS.donations).countDocuments(),
      tickets: await discordDb.collection(TARGET_COLLECTIONS.tickets).countDocuments(),
      ticketMessages: await discordDb.collection(TARGET_COLLECTIONS.ticketMessages).countDocuments(),
      ticketAttachments: await discordDb.collection(TARGET_COLLECTIONS.ticketAttachments).countDocuments(),
      ticketConfigurations: await discordDb.collection(TARGET_COLLECTIONS.ticketConfigurations).countDocuments(),
      honeypotConfigurations: await discordDb.collection(TARGET_COLLECTIONS.honeypotConfigurations).countDocuments(),
    };
  } finally {
    await mongoose.disconnect();
  }
}
