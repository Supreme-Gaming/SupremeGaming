import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { ConnectorRecord } from '@supremegaming/common/interfaces';

import { decryptSecret, encryptSecret } from './connector-crypto';
import { assertDonationConnectorKey } from './donation-connectors';
import { TestConnectorDto } from './dto/test-connector.dto';
import { UpsertConnectorDto } from './dto/upsert-connector.dto';
import { Connector, ConnectorDocument } from './schemas/connector.schema';
import { ShopConnectionManager } from './shop-connection.manager';

@Injectable()
export class ConnectorsService {
  constructor(
    @InjectModel(Connector.name) private readonly connectorModel: Model<ConnectorDocument>,
    private readonly connectionManager: ShopConnectionManager
  ) {}

  /** Returns stored donation connectors without password fields. */
  public async list(): Promise<ConnectorRecord[]> {
    const documents = await this.connectorModel.find().exec();
    return documents.map((document) => this.toRecord(document));
  }

  /** Returns one stored donation connector, or 404 when the known key is missing. */
  public async get(key: string): Promise<ConnectorRecord> {
    const connectorKey = assertDonationConnectorKey(key);
    const document = await this.connectorModel.findOne({ key: connectorKey }).exec();

    if (!document) {
      throw new NotFoundException(`Donation connector ${connectorKey} was not found`);
    }

    return this.toRecord(document);
  }

  /** Saves the connector, then replaces the live shop connection. */
  public async upsert(key: string, payload: UpsertConnectorDto): Promise<ConnectorRecord> {
    const connectorKey = assertDonationConnectorKey(key);
    const existing = await this.connectorModel.findOne({ key: connectorKey }).exec();
    const secretCiphertext = this.resolveSecretCiphertext(payload.password, existing?.secretCiphertext);

    const saved = await this.connectorModel
      .findOneAndUpdate(
        { key: connectorKey },
        {
          key: connectorKey,
          type: payload.type,
          host: payload.host,
          port: payload.port,
          username: payload.username,
          secretCiphertext,
          database: payload.database,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      )
      .exec();

    if (!saved) {
      throw new Error(`Failed to save donation connector ${connectorKey}`);
    }

    try {
      await this.connectionManager.replace(connectorKey, {
        key: connectorKey,
        type: saved.type,
        host: saved.host,
        port: saved.port,
        username: saved.username,
        secretCiphertext: saved.secretCiphertext,
        database: saved.database,
      });
    } catch (error) {
      throw new BadRequestException(
        `Donation connector credentials were stored, but the shop is currently unavailable: ${this.errorMessage(error)}`
      );
    }

    return this.toRecord(saved);
  }

  /** Tests a MariaDB connection. Does not write Mongo. */
  public async test(key: string, payload: TestConnectorDto): Promise<void> {
    const connectorKey = assertDonationConnectorKey(key);
    const existing = await this.connectorModel.findOne({ key: connectorKey }).exec();
    const host = payload.host ?? existing?.host;
    const port = payload.port ?? existing?.port;
    const username = payload.username ?? existing?.username;
    const database = payload.database ?? existing?.database;
    let password: string | undefined;

    try {
      password = this.resolveTestPassword(payload.password, existing?.secretCiphertext);
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }

    if (!host || port === undefined || !username || !database || !password) {
      throw new BadRequestException('Connection test requires host, port, username, password, and database');
    }

    try {
      await this.connectionManager.testConnection({
        key: connectorKey,
        host,
        port,
        username,
        password,
        database,
      });
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  /** Deletes a stored connector and closes its live connection. */
  public async remove(key: string): Promise<void> {
    const connectorKey = assertDonationConnectorKey(key);
    const deleted = await this.connectorModel.findOneAndDelete({ key: connectorKey }).exec();

    if (!deleted) {
      throw new NotFoundException(`Donation connector ${connectorKey} was not found`);
    }

    await this.connectionManager.disconnect(connectorKey);
  }

  private resolveSecretCiphertext(password: string | undefined, existingCiphertext: string | undefined): string {
    if (password?.trim()) {
      return encryptSecret(password);
    }

    if (existingCiphertext) {
      return existingCiphertext;
    }

    throw new BadRequestException('Password is required to create a donation connector');
  }

  private resolveTestPassword(password: string | undefined, existingCiphertext: string | undefined): string | undefined {
    if (password?.trim()) {
      return password;
    }

    if (existingCiphertext) {
      return decryptSecret(existingCiphertext);
    }

    return undefined;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  private toRecord(document: ConnectorDocument): ConnectorRecord {
    return {
      key: document.key,
      type: document.type,
      host: document.host,
      port: document.port,
      username: document.username,
      database: document.database,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString(),
    };
  }
}
