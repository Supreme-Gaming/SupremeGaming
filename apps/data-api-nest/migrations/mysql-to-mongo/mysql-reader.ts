import * as mysql from 'mysql';
import { promisify } from 'util';

import { MigrationConfig } from './migration-config';
import {
  ConfigRow,
  DonationRow,
  TicketAttachmentRow,
  TicketMessageRow,
  TicketRow,
} from './document-mappers';

export interface MysqlTables {
  donations: DonationRow[];
  tickets: TicketRow[];
  ticketMessages: TicketMessageRow[];
  ticketAttachments: TicketAttachmentRow[];
  ticketConfigurations: ConfigRow[];
  honeypotConfigurations: ConfigRow[];
}

const BATCH_SIZE = 1000;

async function readById<T extends object>(
  query: (sql: string, values: unknown[]) => Promise<T[]>,
  tableSql: string,
  idColumn: string
): Promise<T[]> {
  const rows: T[] = [];
  let lastId = 0;
  let batch = await query(`${tableSql} WHERE ${idColumn} > ? ORDER BY ${idColumn} ASC LIMIT ?`, [
    lastId,
    BATCH_SIZE,
  ]);

  while (batch.length > 0) {
    rows.push(...batch);
    lastId = Number(batch[batch.length - 1][idColumn]);
    batch = await query(`${tableSql} WHERE ${idColumn} > ? ORDER BY ${idColumn} ASC LIMIT ?`, [
      lastId,
      BATCH_SIZE,
    ]);
  }

  return rows;
}

export async function readMysqlTables(config: MigrationConfig): Promise<MysqlTables> {
  const connection = mysql.createConnection({
    host: config.mysqlHost,
    port: config.mysqlPort,
    user: config.mysqlUser,
    password: config.mysqlPassword,
    dateStrings: false,
    supportBigNumbers: true,
    bigNumberStrings: true,
  });
  const connect = promisify(connection.connect).bind(connection);
  const query = promisify(connection.query).bind(connection) as (
    sql: string,
    values?: unknown[]
  ) => Promise<unknown>;
  const end = promisify(connection.end).bind(connection);

  await connect();

  try {
    const donations = await readById<DonationRow>(
      async (sql, values) => (await query(sql, values)) as DonationRow[],
      'SELECT * FROM administration.donations',
      'Id'
    );
    const tickets = await readById<TicketRow>(
      async (sql, values) => (await query(sql, values)) as TicketRow[],
      'SELECT * FROM discord_tickets.ticket',
      'id'
    );
    const ticketMessages = await readById<TicketMessageRow>(
      async (sql, values) => (await query(sql, values)) as TicketMessageRow[],
      'SELECT * FROM discord_tickets.ticket_message',
      'id'
    );
    const ticketAttachments = await readById<TicketAttachmentRow>(
      async (sql, values) => (await query(sql, values)) as TicketAttachmentRow[],
      'SELECT * FROM discord_tickets.ticket_attachment',
      'id'
    );
    const ticketConfigurations = await readById<ConfigRow>(
      async (sql, values) => (await query(sql, values)) as ConfigRow[],
      'SELECT * FROM discord_tickets.ticket_configuration',
      'id'
    );
    const honeypotConfigurations = await readById<ConfigRow>(
      async (sql, values) => (await query(sql, values)) as ConfigRow[],
      'SELECT * FROM discord_tickets.honeypot_configuration',
      'id'
    );

    return {
      donations,
      tickets,
      ticketMessages,
      ticketAttachments,
      ticketConfigurations,
      honeypotConfigurations,
    };
  } finally {
    await end();
  }
}
