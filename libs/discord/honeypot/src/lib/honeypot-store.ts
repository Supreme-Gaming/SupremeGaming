import mongoose, { type Connection, type Model } from 'mongoose';

import { HoneypotConfiguration, HoneypotConfigurationSchema } from './schemas/honeypot-configuration.schema';

let honeypotConfigurationModel: Model<HoneypotConfiguration> | undefined;

/** Bind a honeypot configuration model, including test doubles. */
export function setHoneypotConfigurationModel(model: Model<HoneypotConfiguration>): void {
  honeypotConfigurationModel = model;
}

/** Connect mongoose and bind the honeypot model to the discord_tickets database. */
export async function connectHoneypotMongo(uri: string): Promise<void> {
  if (!uri) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(uri);
  setHoneypotConfigurationModel(createHoneypotConfigurationModel(mongoose.connection.useDb('discord_tickets')));
  await getHoneypotConfigurationModel().syncIndexes();
}

/** Load the stored honeypot config for a Discord server, or null when none exists. */
export async function loadHoneypotConfiguration(serverId: string): Promise<unknown | null> {
  const configuration = await getHoneypotConfigurationModel().findOne({ serverId });

  if (!configuration) {
    return null;
  }

  return configuration.config;
}

/** Insert or replace the honeypot config for a Discord server. */
export async function saveHoneypotConfiguration(serverId: string, config: unknown): Promise<void> {
  await getHoneypotConfigurationModel().findOneAndUpdate(
    { serverId },
    { serverId, config, updatedAt: new Date() },
    { upsert: true, new: true }
  );
}

function getHoneypotConfigurationModel(): Model<HoneypotConfiguration> {
  if (!honeypotConfigurationModel) {
    throw new Error('Honeypot Mongo connection is not initialized');
  }

  return honeypotConfigurationModel;
}

function createHoneypotConfigurationModel(connection: Connection): Model<HoneypotConfiguration> {
  return (
    connection.models['HoneypotConfiguration'] ??
    connection.model<HoneypotConfiguration>('HoneypotConfiguration', HoneypotConfigurationSchema)
  );
}
