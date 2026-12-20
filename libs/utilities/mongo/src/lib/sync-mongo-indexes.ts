export interface MongoIndexSyncConnection {
  syncIndexes(): Promise<Record<string, string[]>>;
}

/**
 * Make MongoDB indexes match the current schemas. Drops stale indexes and creates missing ones.
 */
export async function syncMongoIndexes(connection: MongoIndexSyncConnection): Promise<string[]> {
  const droppedByModel = await connection.syncIndexes();

  return Object.values(droppedByModel).flat();
}
