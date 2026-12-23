import { RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';

import { PERMISSIONS_KEY } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { PermissionsGuard } from '../auth/guards/permissions/permissions.guard';
import { ConnectorsController } from './connectors.controller';
import { ConnectorsModule } from './connectors.module';
import { ConnectorsService } from './connectors.service';
import { ShopConnectionManager } from './shop-connection.manager';

const upsertPayload = {
  type: 'mariadb' as const,
  host: 'host.docker.internal',
  port: 3307,
  username: 'root',
  password: 'localdev',
  database: 'asa_shop',
};

const record = {
  key: 'asa-donations',
  type: 'mariadb' as const,
  host: upsertPayload.host,
  port: upsertPayload.port,
  username: upsertPayload.username,
  database: upsertPayload.database,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

describe('ConnectorsController', () => {
  let controller: ConnectorsController;
  const connectorsService = {
    list: jest.fn(),
    get: jest.fn(),
    upsert: jest.fn(),
    test: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ConnectorsController],
      providers: [{ provide: ConnectorsService, useValue: connectorsService }],
    }).compile();

    controller = module.get(ConnectorsController);
  });

  it('lists connectors', async () => {
    connectorsService.list.mockResolvedValue([record]);

    await expect(controller.list()).resolves.toEqual([record]);
    expect(connectorsService.list).toHaveBeenCalledWith();
  });

  it('returns one connector', async () => {
    connectorsService.get.mockResolvedValue(record);

    await expect(controller.get('asa-donations')).resolves.toEqual(record);
    expect(connectorsService.get).toHaveBeenCalledWith('asa-donations');
  });

  it('upserts a connector', async () => {
    connectorsService.upsert.mockResolvedValue(record);

    await expect(controller.upsert('asa-donations', upsertPayload)).resolves.toEqual(record);
    expect(connectorsService.upsert).toHaveBeenCalledWith('asa-donations', upsertPayload);
  });

  it('tests a connector connection', async () => {
    connectorsService.test.mockResolvedValue(undefined);

    await expect(controller.test('asa-donations', upsertPayload)).resolves.toBeUndefined();
    expect(connectorsService.test).toHaveBeenCalledWith('asa-donations', upsertPayload);
  });

  it('deletes a connector', async () => {
    connectorsService.remove.mockResolvedValue(undefined);

    await expect(controller.remove('asa-donations')).resolves.toBeUndefined();
    expect(connectorsService.remove).toHaveBeenCalledWith('asa-donations');
  });

  it.each([
    ['list', ConnectorsController.prototype.list],
    ['get', ConnectorsController.prototype.get],
    ['upsert', ConnectorsController.prototype.upsert],
    ['test', ConnectorsController.prototype.test],
    ['remove', ConnectorsController.prototype.remove],
  ])('requires connectors.manage on %s', (_name, handler) => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, handler)).toEqual([Permission.ConnectorsManage]);
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([JwtGuard, PermissionsGuard]);
  });

  it('registers the admin connector routes', () => {
    expect(Reflect.getMetadata(PATH_METADATA, ConnectorsController)).toBe('connectors');
    expect(Reflect.getMetadata(METHOD_METADATA, ConnectorsController.prototype.list)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, ConnectorsController.prototype.list)).toBe('/');
    expect(Reflect.getMetadata(METHOD_METADATA, ConnectorsController.prototype.get)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, ConnectorsController.prototype.get)).toBe(':key');
    expect(Reflect.getMetadata(METHOD_METADATA, ConnectorsController.prototype.upsert)).toBe(RequestMethod.PUT);
    expect(Reflect.getMetadata(PATH_METADATA, ConnectorsController.prototype.upsert)).toBe(':key');
    expect(Reflect.getMetadata(METHOD_METADATA, ConnectorsController.prototype.test)).toBe(RequestMethod.POST);
    expect(Reflect.getMetadata(PATH_METADATA, ConnectorsController.prototype.test)).toBe(':key/test');
    expect(Reflect.getMetadata(METHOD_METADATA, ConnectorsController.prototype.remove)).toBe(RequestMethod.DELETE);
    expect(Reflect.getMetadata(PATH_METADATA, ConnectorsController.prototype.remove)).toBe(':key');
  });
});

describe('ConnectorsModule', () => {
  it('connects stored connectors on bootstrap', async () => {
    const shopConnectionManager = { connectAll: jest.fn().mockResolvedValue(undefined) };
    const module = new ConnectorsModule(shopConnectionManager as unknown as ShopConnectionManager);

    await module.onApplicationBootstrap();

    expect(shopConnectionManager.connectAll).toHaveBeenCalledWith();
  });
});
