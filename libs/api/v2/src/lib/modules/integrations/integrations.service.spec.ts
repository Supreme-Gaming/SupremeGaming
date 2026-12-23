import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { decryptIntegrationPassword, encryptIntegrationPassword } from './integration-crypto';
import { IntegrationsService } from './integrations.service';
import { Integration } from './schemas/integration.schema';
import { ShopConnectionManager } from './shop-connection.manager';

const upsertPayload = {
  type: 'mariadb' as const,
  host: 'host.docker.internal',
  port: 3307,
  username: 'root',
  password: 'localdev',
  database: 'asa_shop',
};

const createdAt = new Date('2026-01-01T00:00:00.000Z');
const updatedAt = new Date('2026-01-02T00:00:00.000Z');

function queryResult<T>(value: T) {
  return {
    exec: jest.fn().mockResolvedValue(value),
  };
}

describe('IntegrationsService', () => {
  const originalKey = process.env.INTEGRATIONS_ENCRYPTION_KEY;
  let service: IntegrationsService;
  let existingCiphertext: string;
  let existingDocument: Record<string, unknown>;
  let savedDocument: Record<string, unknown>;

  const integrationModel = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findOneAndDelete: jest.fn(),
  };

  const connectionManager = {
    replace: jest.fn(),
    disconnect: jest.fn(),
    testConnection: jest.fn(),
  };

  beforeEach(async () => {
    process.env.INTEGRATIONS_ENCRYPTION_KEY = 'test-integrations-key';
    jest.resetAllMocks();

    existingCiphertext = encryptIntegrationPassword('stored-secret');
    existingDocument = {
      key: 'asa-donations',
      type: 'mariadb',
      host: '127.0.0.1',
      port: 3307,
      username: 'root',
      passwordEncrypted: existingCiphertext,
      database: 'asa_shop',
      createdAt,
      updatedAt,
    };
    savedDocument = {
      ...existingDocument,
      host: upsertPayload.host,
      username: upsertPayload.username,
      database: upsertPayload.database,
    };

    integrationModel.find.mockReturnValue(queryResult([existingDocument]));
    integrationModel.findOne.mockReturnValue(queryResult(existingDocument));
    integrationModel.findOneAndUpdate.mockReturnValue(queryResult(savedDocument));
    integrationModel.findOneAndDelete.mockReturnValue(queryResult(existingDocument));
    connectionManager.replace.mockResolvedValue(undefined);
    connectionManager.disconnect.mockResolvedValue(undefined);
    connectionManager.testConnection.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IntegrationsService,
        { provide: getModelToken(Integration.name), useValue: integrationModel },
        { provide: ShopConnectionManager, useValue: connectionManager },
      ],
    }).compile();

    service = module.get(IntegrationsService);
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.INTEGRATIONS_ENCRYPTION_KEY;
    } else {
      process.env.INTEGRATIONS_ENCRYPTION_KEY = originalKey;
    }
  });

  it('creates an integration without returning password fields', async () => {
    const saved = await service.upsert('asa-donations', upsertPayload);
    expect(saved).toEqual(expect.objectContaining({ key: 'asa-donations', database: 'asa_shop' }));
    expect(saved).not.toHaveProperty('password');
    expect(saved).not.toHaveProperty('passwordEncrypted');
    expect(connectionManager.replace).toHaveBeenCalled();
  });

  it('keeps the stored password when update omits it', async () => {
    await service.upsert('asa-donations', { ...upsertPayload, password: undefined });
    expect(integrationModel.findOneAndUpdate).toHaveBeenCalledWith(
      { key: 'asa-donations' },
      expect.objectContaining({ passwordEncrypted: existingCiphertext }),
      expect.anything()
    );
  });

  it('rejects create without a password', async () => {
    integrationModel.findOne.mockReturnValue({ exec: async () => null });
    await expect(service.upsert('asa-donations', { ...upsertPayload, password: undefined })).rejects.toBeInstanceOf(
      BadRequestException
    );
  });

  it('keeps the stored password when update sends a blank password', async () => {
    await service.upsert('asa-donations', { ...upsertPayload, password: '' });
    expect(integrationModel.findOneAndUpdate).toHaveBeenCalledWith(
      { key: 'asa-donations' },
      expect.objectContaining({ passwordEncrypted: existingCiphertext }),
      expect.anything()
    );
  });

  it('encrypts a provided password before saving', async () => {
    await service.upsert('asa-donations', upsertPayload);

    const update = integrationModel.findOneAndUpdate.mock.calls[0][1] as { passwordEncrypted: string };
    expect(update.passwordEncrypted).not.toBe(upsertPayload.password);
    expect(decryptIntegrationPassword(update.passwordEncrypted)).toBe(upsertPayload.password);
  });

  it('writes Mongo before replacing the live connection', async () => {
    const order: string[] = [];
    integrationModel.findOneAndUpdate.mockImplementation(() => {
      order.push('mongo');
      return queryResult(savedDocument);
    });
    connectionManager.replace.mockImplementation(async () => {
      order.push('replace');
    });

    await service.upsert('asa-donations', upsertPayload);

    expect(order).toEqual(['mongo', 'replace']);
  });

  it('keeps the saved document when replace fails', async () => {
    connectionManager.replace.mockRejectedValue(new Error('connect failed'));

    await expect(service.upsert('asa-donations', upsertPayload)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.upsert('asa-donations', upsertPayload)).rejects.toMatchObject({
      message:
        'Donation integration credentials were stored, but the shop is currently unavailable: connect failed',
    });
    expect(integrationModel.findOneAndUpdate).toHaveBeenCalled();
    expect(integrationModel.findOneAndDelete).not.toHaveBeenCalled();
  });

  it('rejects an unknown key', async () => {
    await expect(service.upsert('shop', upsertPayload)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.get('shop')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.remove('shop')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.test('shop', upsertPayload)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists stored integrations without password fields', async () => {
    const records = await service.list();

    expect(records).toEqual([
      expect.objectContaining({
        key: 'asa-donations',
        database: 'asa_shop',
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      }),
    ]);
    expect(records[0]).not.toHaveProperty('password');
    expect(records[0]).not.toHaveProperty('passwordEncrypted');
  });

  it('returns one stored integration without password fields', async () => {
    const record = await service.get('asa-donations');

    expect(record).toEqual(
      expect.objectContaining({
        key: 'asa-donations',
        host: '127.0.0.1',
        database: 'asa_shop',
      })
    );
    expect(record).not.toHaveProperty('password');
    expect(record).not.toHaveProperty('passwordEncrypted');
  });

  it('returns 404 when GET misses a known key', async () => {
    integrationModel.findOne.mockReturnValue(queryResult(null));

    await expect(service.get('asa-donations')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes a stored integration and disconnects the live connection', async () => {
    await service.remove('asa-donations');

    expect(integrationModel.findOneAndDelete).toHaveBeenCalledWith({ key: 'asa-donations' });
    expect(connectionManager.disconnect).toHaveBeenCalledWith('asa-donations');
  });

  it('returns 404 when DELETE misses a known key', async () => {
    integrationModel.findOneAndDelete.mockReturnValue(queryResult(null));

    await expect(service.remove('asa-donations')).rejects.toBeInstanceOf(NotFoundException);
    expect(connectionManager.disconnect).not.toHaveBeenCalled();
  });

  it('tests a connection without writing Mongo', async () => {
    await service.test('asa-donations', upsertPayload);

    expect(connectionManager.testConnection).toHaveBeenCalledWith({
      key: 'asa-donations',
      host: upsertPayload.host,
      port: upsertPayload.port,
      username: upsertPayload.username,
      password: upsertPayload.password,
      database: upsertPayload.database,
    });
    expect(integrationModel.findOneAndUpdate).not.toHaveBeenCalled();
    expect(integrationModel.findOneAndDelete).not.toHaveBeenCalled();
  });

  it('tests with the stored password when the payload omits it', async () => {
    await service.test('asa-donations', { ...upsertPayload, password: undefined });

    expect(connectionManager.testConnection).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'asa-donations',
        password: 'stored-secret',
      })
    );
    expect(integrationModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('fills omitted test fields from the stored integration', async () => {
    await service.test('asa-donations', { password: undefined });

    expect(connectionManager.testConnection).toHaveBeenCalledWith({
      key: 'asa-donations',
      host: existingDocument.host,
      port: existingDocument.port,
      username: existingDocument.username,
      password: 'stored-secret',
      database: existingDocument.database,
    });
  });

  it('rejects a test without a password when no integration is stored', async () => {
    integrationModel.findOne.mockReturnValue(queryResult(null));

    await expect(service.test('asa-donations', { ...upsertPayload, password: undefined })).rejects.toBeInstanceOf(
      BadRequestException
    );
    expect(connectionManager.testConnection).not.toHaveBeenCalled();
  });

  it('returns 400 with the driver error when a connection test fails', async () => {
    connectionManager.testConnection.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3307'));

    await expect(service.test('asa-donations', upsertPayload)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.test('asa-donations', upsertPayload)).rejects.toMatchObject({
      message: 'connect ECONNREFUSED 127.0.0.1:3307',
    });
  });

  it('returns 400 when a stored password cannot be decrypted for a connection test', async () => {
    integrationModel.findOne.mockReturnValue(
      queryResult({
        ...existingDocument,
        passwordEncrypted: 'undecryptable-ciphertext',
      })
    );

    await expect(service.test('asa-donations', { ...upsertPayload, password: '' })).rejects.toBeInstanceOf(
      BadRequestException
    );
    expect(connectionManager.testConnection).not.toHaveBeenCalled();
  });
});
