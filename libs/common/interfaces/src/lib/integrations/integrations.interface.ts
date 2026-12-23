export type DonationIntegrationKey = 'ase-donations' | 'atlas-donations' | 'asa-donations';
export type DonationGameId = 'ark-evolved' | 'atlas' | 'ark-ascended';

export interface IntegrationRecord {
  key: DonationIntegrationKey;
  type: 'mariadb';
  host: string;
  port: number;
  username: string;
  database: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertIntegrationPayload {
  type: 'mariadb';
  host: string;
  port: number;
  username: string;
  password?: string;
  database: string;
}

export interface DonationGameAvailability {
  game: DonationGameId;
  integrationKey: DonationIntegrationKey;
}
