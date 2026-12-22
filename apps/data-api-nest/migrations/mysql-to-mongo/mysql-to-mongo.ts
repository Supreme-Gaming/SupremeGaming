import { loadMigrationConfig } from './migration-config';
import {
  mapDonation,
  mapHoneypotConfiguration,
  mapTicket,
  mapTicketAttachment,
  mapTicketConfiguration,
  mapTicketMessage,
  resolveTicketAttachments,
  resolveTicketMessages,
} from './document-mappers';
import { readMysqlTables } from './mysql-reader';
import { writeMongoCollections } from './mongo-writer';

function assertCount(name: string, mysqlCount: number, mongoCount: number): void {
  if (mysqlCount !== mongoCount) {
    throw new Error(`${name} count mismatch: MySQL ${mysqlCount}, Mongo ${mongoCount}`);
  }
}

export async function migrateMysqlToMongo(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const config = loadMigrationConfig(env);
  const tables = await readMysqlTables(config);

  const donations = tables.donations.map(mapDonation);
  const tickets = tables.tickets.map(mapTicket);
  const ticketMessages = resolveTicketMessages(tables.ticketMessages.map(mapTicketMessage), tickets);
  const ticketAttachments = resolveTicketAttachments(
    tables.ticketAttachments.map(mapTicketAttachment),
    ticketMessages
  );
  const ticketConfigurations = tables.ticketConfigurations.map(mapTicketConfiguration);
  const honeypotConfigurations = tables.honeypotConfigurations.map(mapHoneypotConfiguration);

  const counts = await writeMongoCollections(config.mongoUri, {
    donations,
    tickets,
    ticketMessages,
    ticketAttachments,
    ticketConfigurations,
    honeypotConfigurations,
  });

  assertCount('donations', tables.donations.length, counts.donations);
  assertCount('tickets', tables.tickets.length, counts.tickets);
  assertCount('ticketMessages', tables.ticketMessages.length, counts.ticketMessages);
  assertCount('ticketAttachments', tables.ticketAttachments.length, counts.ticketAttachments);
  assertCount('ticketConfigurations', tables.ticketConfigurations.length, counts.ticketConfigurations);
  assertCount('honeypotConfigurations', tables.honeypotConfigurations.length, counts.honeypotConfigurations);

  console.log(counts);
}

if (require.main === module) {
  migrateMysqlToMongo().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
