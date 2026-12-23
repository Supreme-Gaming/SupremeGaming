import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DataSource, DataSourceOptions, Repository } from 'typeorm';

import { AsaPlayerEntity, PlayerEntity } from '@supremegaming/common/entities/v1';
import { DonationConnectorKey, DonationGameAvailability } from '@supremegaming/common/interfaces';

import { decryptSecret } from './connector-crypto';
import { assertDonationConnectorKey, connectorKeyForGame, DONATION_CONNECTORS } from './donation-connectors';
import { Connector, ConnectorDocument } from './schemas/connector.schema';

export const SHOP_DATA_SOURCE_FACTORY = 'SHOP_DATA_SOURCE_FACTORY';

export type ShopDataSourceFactory = (options: DataSourceOptions) => DataSource;

export interface ShopConnectionRecord {
  key: DonationConnectorKey;
  type: 'mariadb';
  host: string;
  port: number;
  username: string;
  secretCiphertext: string;
  database: string;
}

export interface ShopTestConnectionOptions {
  key: string;
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

interface ShopConnectionTarget {
  key: DonationConnectorKey;
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

@Injectable()
export class ShopConnectionManager {
  private readonly logger = new Logger(ShopConnectionManager.name);
  private readonly connections = new Map<DonationConnectorKey, DataSource>();
  private readonly createDataSource: ShopDataSourceFactory;

  constructor(
    @InjectModel(Connector.name) private readonly connectorModel: Model<ConnectorDocument>,
    @Optional() @Inject(SHOP_DATA_SOURCE_FACTORY) dataSourceFactory?: ShopDataSourceFactory
  ) {
    this.createDataSource = dataSourceFactory ?? ((options) => new DataSource(options));
  }

  /** Loads stored connectors and opens a live MariaDB connection for each decryptable record. */
  public async connectAll(): Promise<void> {
    try {
      const records = await this.connectorModel.find().exec();

      for (const record of records) {
        try {
          await this.replace(record.key, record);
        } catch (error) {
          this.logger.error(
            `Failed to connect donation connector ${record.key}`,
            error instanceof Error ? error.stack : String(error)
          );
        }
      }
    } catch (error) {
      this.logger.error(
        'Failed to load donation connectors',
        error instanceof Error ? error.stack : String(error)
      );
    }
  }

  /** Replaces the live connection for a key. Closes any previous live connection if the new open fails. */
  public async replace(key: string, record: ShopConnectionRecord): Promise<void> {
    const connectorKey = assertDonationConnectorKey(key);
    const previous = this.connections.get(connectorKey);

    let dataSource: DataSource;

    try {
      const password = decryptSecret(record.secretCiphertext);
      dataSource = await this.openConnection({
        key: connectorKey,
        host: record.host,
        port: record.port,
        username: record.username,
        password,
        database: record.database,
      });
    } catch (error) {
      if (previous) {
        this.connections.delete(connectorKey);
        await this.closeDataSource(previous);
      }

      throw error;
    }

    this.connections.set(connectorKey, dataSource);

    if (previous) {
      await this.closeDataSource(previous);
    }
  }

  /** Closes and drops the live connection for a key when one exists. */
  public async disconnect(key: string): Promise<void> {
    const connectorKey = assertDonationConnectorKey(key);
    const current = this.connections.get(connectorKey);

    if (!current) {
      return;
    }

    this.connections.delete(connectorKey);
    await this.closeDataSource(current);
  }

  public isLive(key: string): boolean {
    const dataSource = this.connections.get(key as DonationConnectorKey);
    return Boolean(dataSource?.isInitialized);
  }

  public liveDonationGames(): DonationGameAvailability[] {
    const games: DonationGameAvailability[] = [];

    for (const key of this.connections.keys()) {
      if (!this.isLive(key)) {
        continue;
      }

      games.push({
        game: DONATION_CONNECTORS[key].game,
        connectorKey: key,
      });
    }

    return games;
  }

  public playerRepository(game: string): Repository<PlayerEntity> | Repository<AsaPlayerEntity> | null {
    const key = connectorKeyForGame(game);

    if (!key || !this.isLive(key)) {
      return null;
    }

    const dataSource = this.connections.get(key);

    if (!dataSource) {
      return null;
    }

    if (key === 'asa-donations') {
      return dataSource.getRepository(AsaPlayerEntity);
    }

    return dataSource.getRepository(PlayerEntity);
  }

  /** Opens a MariaDB connection with the given credentials, then closes it. Throws on failure. */
  public async testConnection(options: ShopTestConnectionOptions): Promise<void> {
    const key = assertDonationConnectorKey(options.key);
    const dataSource = await this.openConnection({
      key,
      host: options.host,
      port: options.port,
      username: options.username,
      password: options.password,
      database: options.database,
    });

    await this.closeDataSource(dataSource);
  }

  private async openConnection(target: ShopConnectionTarget): Promise<DataSource> {
    const dataSource = this.createDataSource({
      type: 'mariadb',
      host: target.host,
      port: target.port,
      username: target.username,
      password: target.password,
      database: target.database,
      synchronize: false,
      entities: target.key === 'asa-donations' ? [AsaPlayerEntity] : [PlayerEntity],
    });

    try {
      await dataSource.initialize();
      return dataSource;
    } catch (error) {
      await this.closeDataSource(dataSource);
      throw error;
    }
  }

  private async closeDataSource(dataSource: DataSource): Promise<void> {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}
