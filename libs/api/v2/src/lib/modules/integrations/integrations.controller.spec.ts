import { RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';

import { PERMISSIONS_KEY } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { PermissionsGuard } from '../auth/guards/permissions/permissions.guard';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsModule } from './integrations.module';
import { IntegrationsService } from './integrations.service';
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

describe('IntegrationsController', () => {
  let controller: IntegrationsController;
  const integrationsService = {
    list: jest.fn(),
    get: jest.fn(),
    upsert: jest.fn(),
    test: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [IntegrationsController],
      providers: [{ provide: IntegrationsService, useValue: integrationsService }],
    }).compile();

    controller = module.get(IntegrationsController);
  });

  it('lists integrations', async () => {
    integrationsService.list.mockResolvedValue([record]);

    await expect(controller.list()).resolves.toEqual([record]);
    expect(integrationsService.list).toHaveBeenCalledWith();
  });

  it('returns one integration', async () => {
    integrationsService.get.mockResolvedValue(record);

    await expect(controller.get('asa-donations')).resolves.toEqual(record);
    expect(integrationsService.get).toHaveBeenCalledWith('asa-donations');
  });

  it('upserts an integration', async () => {
    integrationsService.upsert.mockResolvedValue(record);

    await expect(controller.upsert('asa-donations', upsertPayload)).resolves.toEqual(record);
    expect(integrationsService.upsert).toHaveBeenCalledWith('asa-donations', upsertPayload);
  });

  it('tests an integration connection', async () => {
    integrationsService.test.mockResolvedValue(undefined);

    await expect(controller.test('asa-donations', upsertPayload)).resolves.toBeUndefined();
    expect(integrationsService.test).toHaveBeenCalledWith('asa-donations', upsertPayload);
  });

  it('deletes an integration', async () => {
    integrationsService.remove.mockResolvedValue(undefined);

    await expect(controller.remove('asa-donations')).resolves.toBeUndefined();
    expect(integrationsService.remove).toHaveBeenCalledWith('asa-donations');
  });

  it.each([
    ['list', IntegrationsController.prototype.list],
    ['get', IntegrationsController.prototype.get],
    ['upsert', IntegrationsController.prototype.upsert],
    ['test', IntegrationsController.prototype.test],
    ['remove', IntegrationsController.prototype.remove],
  ])('requires integrations.manage on %s', (_name, handler) => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, handler)).toEqual([Permission.IntegrationsManage]);
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([JwtGuard, PermissionsGuard]);
  });

  it('registers the admin integration routes', () => {
    expect(Reflect.getMetadata(PATH_METADATA, IntegrationsController)).toBe('integrations');
    expect(Reflect.getMetadata(METHOD_METADATA, IntegrationsController.prototype.list)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, IntegrationsController.prototype.list)).toBe('/');
    expect(Reflect.getMetadata(METHOD_METADATA, IntegrationsController.prototype.get)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(PATH_METADATA, IntegrationsController.prototype.get)).toBe(':key');
    expect(Reflect.getMetadata(METHOD_METADATA, IntegrationsController.prototype.upsert)).toBe(RequestMethod.PUT);
    expect(Reflect.getMetadata(PATH_METADATA, IntegrationsController.prototype.upsert)).toBe(':key');
    expect(Reflect.getMetadata(METHOD_METADATA, IntegrationsController.prototype.test)).toBe(RequestMethod.POST);
    expect(Reflect.getMetadata(PATH_METADATA, IntegrationsController.prototype.test)).toBe(':key/test');
    expect(Reflect.getMetadata(METHOD_METADATA, IntegrationsController.prototype.remove)).toBe(RequestMethod.DELETE);
    expect(Reflect.getMetadata(PATH_METADATA, IntegrationsController.prototype.remove)).toBe(':key');
  });
});

describe('IntegrationsModule', () => {
  it('connects stored integrations on bootstrap', async () => {
    const shopConnectionManager = { connectAll: jest.fn().mockResolvedValue(undefined) };
    const module = new IntegrationsModule(shopConnectionManager as unknown as ShopConnectionManager);

    await module.onApplicationBootstrap();

    expect(shopConnectionManager.connectAll).toHaveBeenCalledWith();
  });
});
