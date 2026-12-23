export type DonationConnectorKey = 'ase-donations' | 'atlas-donations' | 'asa-donations';
export type DonationGameId = 'ark-evolved' | 'atlas' | 'ark-ascended';

export interface ConnectorRecord {
  key: DonationConnectorKey;
  type: 'mariadb';
  host: string;
  port: number;
  username: string;
  database: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertConnectorPayload {
  type: 'mariadb';
  host: string;
  port: number;
  username: string;
  password?: string;
  database: string;
}

export interface DonationGameAvailability {
  game: DonationGameId;
  connectorKey: DonationConnectorKey;
}
