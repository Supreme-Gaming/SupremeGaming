import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { IntegrationRecord } from '@supremegaming/common/interfaces';

import { assertDonationIntegrationKey } from './donation-integrations';
import { TestIntegrationDto } from './dto/test-integration.dto';
import { UpsertIntegrationDto } from './dto/upsert-integration.dto';
import { decryptIntegrationPassword, encryptIntegrationPassword } from './integration-crypto';
import { Integration, IntegrationDocument } from './schemas/integration.schema';
import { ShopConnectionManager } from './shop-connection.manager';

@Injectable()
export class IntegrationsService {
  constructor(
    @InjectModel(Integration.name) private readonly integrationModel: Model<IntegrationDocument>,
    private readonly connectionManager: ShopConnectionManager
  ) {}

  /** Returns stored donation integrations without password fields. */
  public async list(): Promise<IntegrationRecord[]> {
    const documents = await this.integrationModel.find().exec();
    return documents.map((document) => this.toRecord(document));
  }

  /** Returns one stored donation integration, or 404 when the known key is missing. */
  public async get(key: string): Promise<IntegrationRecord> {
    const integrationKey = assertDonationIntegrationKey(key);
    const document = await this.integrationModel.findOne({ key: integrationKey }).exec();

    if (!document) {
      throw new NotFoundException(`Donation integration ${integrationKey} was not found`);
    }

    return this.toRecord(document);
  }

  /** Saves the integration, then replaces the live shop connection. */
  public async upsert(key: string, payload: UpsertIntegrationDto): Promise<IntegrationRecord> {
    const integrationKey = assertDonationIntegrationKey(key);
    const existing = await this.integrationModel.findOne({ key: integrationKey }).exec();
    const passwordEncrypted = this.resolvePasswordEncrypted(payload.password, existing?.passwordEncrypted);

    const saved = await this.integrationModel
      .findOneAndUpdate(
        { key: integrationKey },
        {
          key: integrationKey,
          type: payload.type,
          host: payload.host,
          port: payload.port,
          username: payload.username,
          passwordEncrypted,
          database: payload.database,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      )
      .exec();

    if (!saved) {
      throw new Error(`Failed to save donation integration ${integrationKey}`);
    }

    try {
      await this.connectionManager.replace(integrationKey, {
        key: integrationKey,
        type: saved.type,
        host: saved.host,
        port: saved.port,
        username: saved.username,
        passwordEncrypted: saved.passwordEncrypted,
        database: saved.database,
      });
    } catch (error) {
      throw new BadRequestException(
        `Donation integration credentials were stored, but the shop is currently unavailable: ${this.errorMessage(error)}`
      );
    }

    return this.toRecord(saved);
  }

  /** Tests a MariaDB connection. Does not write Mongo. */
  public async test(key: string, payload: TestIntegrationDto): Promise<void> {
    const integrationKey = assertDonationIntegrationKey(key);
    const existing = await this.integrationModel.findOne({ key: integrationKey }).exec();
    const host = payload.host ?? existing?.host;
    const port = payload.port ?? existing?.port;
    const username = payload.username ?? existing?.username;
    const database = payload.database ?? existing?.database;
    let password: string | undefined;

    try {
      password = this.resolveTestPassword(payload.password, existing?.passwordEncrypted);
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }

    if (!host || port === undefined || !username || !database || !password) {
      throw new BadRequestException('Connection test requires host, port, username, password, and database');
    }

    try {
      await this.connectionManager.testConnection({
        key: integrationKey,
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

  /** Deletes a stored integration and closes its live connection. */
  public async remove(key: string): Promise<void> {
    const integrationKey = assertDonationIntegrationKey(key);
    const deleted = await this.integrationModel.findOneAndDelete({ key: integrationKey }).exec();

    if (!deleted) {
      throw new NotFoundException(`Donation integration ${integrationKey} was not found`);
    }

    await this.connectionManager.disconnect(integrationKey);
  }

  private resolvePasswordEncrypted(password: string | undefined, existingCiphertext: string | undefined): string {
    if (password?.trim()) {
      return encryptIntegrationPassword(password);
    }

    if (existingCiphertext) {
      return existingCiphertext;
    }

    throw new BadRequestException('Password is required to create a donation integration');
  }

  private resolveTestPassword(password: string | undefined, existingCiphertext: string | undefined): string | undefined {
    if (password?.trim()) {
      return password;
    }

    if (existingCiphertext) {
      return decryptIntegrationPassword(existingCiphertext);
    }

    return undefined;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  private toRecord(document: IntegrationDocument): IntegrationRecord {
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
