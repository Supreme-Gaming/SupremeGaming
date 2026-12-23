import { Logger } from '@nestjs/common';
import { DataSource, DataSourceOptions, Repository } from 'typeorm';

import { AsaPlayerEntity, PlayerEntity } from '@supremegaming/common/entities/v1';

import { encryptIntegrationPassword } from './integration-crypto';
import { ShopConnectionManager, ShopConnectionRecord, ShopTestConnectionOptions } from './shop-connection.manager';

interface MockDataSource {
  initialize: jest.Mock;
  destroy: jest.Mock;
  isInitialized: boolean;
  getRepository: jest.Mock;
}

describe('ShopConnectionManager', () => {
  const originalKey = process.env.INTEGRATIONS_ENCRYPTION_KEY;
  const playerRepo = { findOne: jest.fn() } as unknown as Repository<PlayerEntity>;
  const asaRepo = { findOne: jest.fn() } as unknown as Repository<AsaPlayerEntity>;

  let manager: ShopConnectionManager;
  let integrationModel: { find: jest.Mock };
  let createdSources: Array<{ options: DataSourceOptions; source: MockDataSource }>;
  let createDataSource: jest.Mock;
  let asaRecord: ShopConnectionRecord;
  let aseRecord: ShopConnectionRecord;

  beforeEach(() => {
    process.env.INTEGRATIONS_ENCRYPTION_KEY = 'test-integrations-key';
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    createdSources = [];
    createDataSource = jest.fn((options: DataSourceOptions) => {
      const source: MockDataSource = {
        initialize: jest.fn().mockImplementation(async () => {
          source.isInitialized = true;
        }),
        destroy: jest.fn().mockImplementation(async () => {
          source.isInitialized = false;
        }),
        isInitialized: false,
        getRepository: jest.fn((entity) => (entity === AsaPlayerEntity ? asaRepo : playerRepo)),
      };

      createdSources.push({ options, source });
      return source as unknown as DataSource;
    });

    integrationModel = {
      find: jest.fn().mockReturnValue({ exec: async () => [] }),
    };

    asaRecord = {
      key: 'asa-donations',
      type: 'mariadb',
      host: '127.0.0.1',
      port: 3307,
      username: 'root',
      passwordEncrypted: encryptIntegrationPassword('asa-secret'),
      database: 'asa_shop',
    };

    aseRecord = {
      key: 'ase-donations',
      type: 'mariadb',
      host: '127.0.0.1',
      port: 3307,
      username: 'root',
      passwordEncrypted: encryptIntegrationPassword('ase-secret'),
      database: 'shop',
    };

    manager = new ShopConnectionManager(integrationModel as never, createDataSource);
  });

  afterEach(() => {
    jest.restoreAllMocks();

    if (originalKey === undefined) {
      delete process.env.INTEGRATIONS_ENCRYPTION_KEY;
    } else {
      process.env.INTEGRATIONS_ENCRYPTION_KEY = originalKey;
    }
  });

  it('marks a key live after replace', async () => {
    await manager.replace('asa-donations', asaRecord);
    expect(manager.isLive('asa-donations')).toBe(true);
  });

  it('closes a live connection on disconnect', async () => {
    await manager.replace('asa-donations', asaRecord);
    await manager.disconnect('asa-donations');
    expect(manager.isLive('asa-donations')).toBe(false);
    expect(createdSources[0].source.destroy).toHaveBeenCalled();
  });

  it('skips a stored integration whose password cannot decrypt', async () => {
    integrationModel.find.mockReturnValue({ exec: async () => [{ ...asaRecord, passwordEncrypted: 'bad' }] });
    await manager.connectAll();
    expect(manager.isLive('asa-donations')).toBe(false);
  });

  it('returns only live donation games', async () => {
    await manager.replace('asa-donations', asaRecord);
    expect(manager.liveDonationGames()).toEqual([{ game: 'ark-ascended', integrationKey: 'asa-donations' }]);
  });

  it('opens MariaDB with synchronize disabled and the ASA player entity', async () => {
    await manager.replace('asa-donations', asaRecord);

    expect(createDataSource).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mariadb',
        synchronize: false,
        host: asaRecord.host,
        port: asaRecord.port,
        username: asaRecord.username,
        password: 'asa-secret',
        database: asaRecord.database,
        entities: [AsaPlayerEntity],
      })
    );
  });

  it('opens PlayerEntity for ASE and Atlas keys', async () => {
    await manager.replace('ase-donations', aseRecord);

    expect(createDataSource).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mariadb',
        synchronize: false,
        entities: [PlayerEntity],
        password: 'ase-secret',
      })
    );
  });

  it('connects stored integrations on connectAll', async () => {
    integrationModel.find.mockReturnValue({ exec: async () => [asaRecord, aseRecord] });

    await manager.connectAll();

    expect(manager.isLive('asa-donations')).toBe(true);
    expect(manager.isLive('ase-donations')).toBe(true);
    expect(manager.liveDonationGames()).toEqual([
      { game: 'ark-ascended', integrationKey: 'asa-donations' },
      { game: 'ark-evolved', integrationKey: 'ase-donations' },
    ]);
  });

  it('logs and skips a failed startup without throwing', async () => {
    createDataSource.mockImplementation((options: DataSourceOptions) => {
      const source: MockDataSource = {
        initialize: jest.fn().mockRejectedValue(new Error('connect failed')),
        destroy: jest.fn().mockResolvedValue(undefined),
        isInitialized: false,
        getRepository: jest.fn(),
      };

      createdSources.push({ options, source });
      return source as unknown as DataSource;
    });
    integrationModel.find.mockReturnValue({ exec: async () => [asaRecord] });

    await expect(manager.connectAll()).resolves.toBeUndefined();
    expect(manager.isLive('asa-donations')).toBe(false);
    expect(Logger.prototype.error).toHaveBeenCalled();
  });

  it('does not throw from connectAll when loading integrations fails', async () => {
    integrationModel.find.mockReturnValue({
      exec: async () => {
        throw new Error('mongo unavailable');
      },
    });

    await expect(manager.connectAll()).resolves.toBeUndefined();
  });

  it('closes the previous live connection when replace fails', async () => {
    await manager.replace('asa-donations', asaRecord);

    createDataSource.mockImplementationOnce((options: DataSourceOptions) => {
      const source: MockDataSource = {
        initialize: jest.fn().mockRejectedValue(new Error('replace failed')),
        destroy: jest.fn().mockResolvedValue(undefined),
        isInitialized: false,
        getRepository: jest.fn(),
      };

      createdSources.push({ options, source });
      return source as unknown as DataSource;
    });

    await expect(manager.replace('asa-donations', { ...asaRecord, host: '10.0.0.2' })).rejects.toThrow('replace failed');
    expect(createdSources[0].source.destroy).toHaveBeenCalled();
    expect(manager.isLive('asa-donations')).toBe(false);
  });

  it('returns the live player repository for a donation game', async () => {
    await manager.replace('asa-donations', asaRecord);
    await manager.replace('ase-donations', aseRecord);

    expect(manager.playerRepository('ark-ascended')).toBe(asaRepo);
    expect(manager.playerRepository('ark-evolved')).toBe(playerRepo);
  });

  it('returns null when the donation game is unknown or not live', () => {
    expect(manager.playerRepository('ark-ascended')).toBeNull();
    expect(manager.playerRepository('conan')).toBeNull();
  });

  it('tests a connection without leaving it live', async () => {
    const options: ShopTestConnectionOptions = {
      key: 'asa-donations',
      host: '127.0.0.1',
      port: 3307,
      username: 'root',
      password: 'plain-secret',
      database: 'asa_shop',
    };

    await manager.testConnection(options);

    expect(createDataSource).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mariadb',
        synchronize: false,
        password: 'plain-secret',
        entities: [AsaPlayerEntity],
      })
    );
    expect(createdSources[0].source.initialize).toHaveBeenCalled();
    expect(createdSources[0].source.destroy).toHaveBeenCalled();
    expect(manager.isLive('asa-donations')).toBe(false);
  });

  it('throws when a connection test fails', async () => {
    createDataSource.mockImplementation((options: DataSourceOptions) => {
      const source: MockDataSource = {
        initialize: jest.fn().mockRejectedValue(new Error('test failed')),
        destroy: jest.fn().mockResolvedValue(undefined),
        isInitialized: false,
        getRepository: jest.fn(),
      };

      createdSources.push({ options, source });
      return source as unknown as DataSource;
    });

    await expect(
      manager.testConnection({
        key: 'ase-donations',
        host: '127.0.0.1',
        port: 3307,
        username: 'root',
        password: 'plain-secret',
        database: 'shop',
      })
    ).rejects.toThrow('test failed');
  });
});
