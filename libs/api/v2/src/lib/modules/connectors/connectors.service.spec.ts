import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { decryptSecret, encryptSecret } from './connector-crypto';
import { ConnectorsService } from './connectors.service';
import { Connector } from './schemas/connector.schema';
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

describe('ConnectorsService', () => {
  const originalKey = process.env.CONNECTORS_ENCRYPTION_KEY;
  let service: ConnectorsService;
  let existingCiphertext: string;
  let existingDocument: Record<string, unknown>;
  let savedDocument: Record<string, unknown>;

  const connectorModel = {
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
    process.env.CONNECTORS_ENCRYPTION_KEY = 'test-connectors-key';
    jest.resetAllMocks();

    existingCiphertext = encryptSecret('stored-secret');
    existingDocument = {
      key: 'asa-donations',
      type: 'mariadb',
      host: '127.0.0.1',
      port: 3307,
      username: 'root',
      secretCiphertext: existingCiphertext,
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

    connectorModel.find.mockReturnValue(queryResult([existingDocument]));
    connectorModel.findOne.mockReturnValue(queryResult(existingDocument));
    connectorModel.findOneAndUpdate.mockReturnValue(queryResult(savedDocument));
    connectorModel.findOneAndDelete.mockReturnValue(queryResult(existingDocument));
    connectionManager.replace.mockResolvedValue(undefined);
    connectionManager.disconnect.mockResolvedValue(undefined);
    connectionManager.testConnection.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConnectorsService,
        { provide: getModelToken(Connector.name), useValue: connectorModel },
        { provide: ShopConnectionManager, useValue: connectionManager },
      ],
    }).compile();

    service = module.get(ConnectorsService);
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.CONNECTORS_ENCRYPTION_KEY;
    } else {
      process.env.CONNECTORS_ENCRYPTION_KEY = originalKey;
    }
  });

  it('creates a connector without returning password fields', async () => {
    const saved = await service.upsert('asa-donations', upsertPayload);
    expect(saved).toEqual(expect.objectContaining({ key: 'asa-donations', database: 'asa_shop' }));
    expect(saved).not.toHaveProperty('password');
    expect(saved).not.toHaveProperty('secretCiphertext');
    expect(connectionManager.replace).toHaveBeenCalled();
  });

  it('keeps the stored password when update omits it', async () => {
    await service.upsert('asa-donations', { ...upsertPayload, password: undefined });
    expect(connectorModel.findOneAndUpdate).toHaveBeenCalledWith(
      { key: 'asa-donations' },
      expect.objectContaining({ secretCiphertext: existingCiphertext }),
      expect.anything()
    );
  });

  it('rejects create without a password', async () => {
    connectorModel.findOne.mockReturnValue({ exec: async () => null });
    await expect(service.upsert('asa-donations', { ...upsertPayload, password: undefined })).rejects.toBeInstanceOf(
      BadRequestException
    );
  });

  it('keeps the stored password when update sends a blank password', async () => {
    await service.upsert('asa-donations', { ...upsertPayload, password: '' });
    expect(connectorModel.findOneAndUpdate).toHaveBeenCalledWith(
      { key: 'asa-donations' },
      expect.objectContaining({ secretCiphertext: existingCiphertext }),
      expect.anything()
    );
  });

  it('encrypts a provided password before saving', async () => {
    await service.upsert('asa-donations', upsertPayload);

    const update = connectorModel.findOneAndUpdate.mock.calls[0][1] as { secretCiphertext: string };
    expect(update.secretCiphertext).not.toBe(upsertPayload.password);
    expect(decryptSecret(update.secretCiphertext)).toBe(upsertPayload.password);
  });

  it('writes Mongo before replacing the live connection', async () => {
    const order: string[] = [];
    connectorModel.findOneAndUpdate.mockImplementation(() => {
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
        'Donation connector credentials were stored, but the shop is currently unavailable: connect failed',
    });
    expect(connectorModel.findOneAndUpdate).toHaveBeenCalled();
    expect(connectorModel.findOneAndDelete).not.toHaveBeenCalled();
  });

  it('rejects an unknown key', async () => {
    await expect(service.upsert('shop', upsertPayload)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.get('shop')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.remove('shop')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.test('shop', upsertPayload)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists stored connectors without password fields', async () => {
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
    expect(records[0]).not.toHaveProperty('secretCiphertext');
  });

  it('returns one stored connector without password fields', async () => {
    const record = await service.get('asa-donations');

    expect(record).toEqual(
      expect.objectContaining({
        key: 'asa-donations',
        host: '127.0.0.1',
        database: 'asa_shop',
      })
    );
    expect(record).not.toHaveProperty('password');
    expect(record).not.toHaveProperty('secretCiphertext');
  });

  it('returns 404 when GET misses a known key', async () => {
    connectorModel.findOne.mockReturnValue(queryResult(null));

    await expect(service.get('asa-donations')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes a stored connector and disconnects the live connection', async () => {
    await service.remove('asa-donations');

    expect(connectorModel.findOneAndDelete).toHaveBeenCalledWith({ key: 'asa-donations' });
    expect(connectionManager.disconnect).toHaveBeenCalledWith('asa-donations');
  });

  it('returns 404 when DELETE misses a known key', async () => {
    connectorModel.findOneAndDelete.mockReturnValue(queryResult(null));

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
    expect(connectorModel.findOneAndUpdate).not.toHaveBeenCalled();
    expect(connectorModel.findOneAndDelete).not.toHaveBeenCalled();
  });

  it('tests with the stored password when the payload omits it', async () => {
    await service.test('asa-donations', { ...upsertPayload, password: undefined });

    expect(connectionManager.testConnection).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'asa-donations',
        password: 'stored-secret',
      })
    );
    expect(connectorModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('fills omitted test fields from the stored connector', async () => {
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

  it('rejects a test without a password when no connector is stored', async () => {
    connectorModel.findOne.mockReturnValue(queryResult(null));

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
    connectorModel.findOne.mockReturnValue(
      queryResult({
        ...existingDocument,
        secretCiphertext: 'undecryptable-ciphertext',
      })
    );

    await expect(service.test('asa-donations', { ...upsertPayload, password: '' })).rejects.toBeInstanceOf(
      BadRequestException
    );
    expect(connectionManager.testConnection).not.toHaveBeenCalled();
  });
});
