import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { AgentsService } from '../agents/agents.service';
import { PERMISSIONS_KEY } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { HostConfigurationPublisher } from '../hosts/host-configuration.publisher';
import { GameDataService } from './game-data.service';
import { ServersController } from './servers.controller';
import { ServersService } from './servers.service';
import { GameServer } from './schemas/game-server.schema';
import { HostServer } from '../hosts/schemas/host-server.schema';

describe('ServersController', () => {
  let controller: ServersController;
  const serversService = {
    getAllServers: jest.fn(),
    getServerById: jest.fn(),
    getServerByProps: jest.fn(),
    createGameServer: jest.fn(),
    createGameServers: jest.fn(),
    updateGameServer: jest.fn(),
    deleteGameServer: jest.fn(),
    executeServerCommand: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ServersController],
      providers: [
        { provide: ServersService, useValue: serversService },
        { provide: GameDataService, useValue: {} },
        { provide: AgentsService, useValue: { verifyAccessToken: jest.fn() } },
        { provide: HostConfigurationPublisher, useValue: { publishForHost: jest.fn() } },
        { provide: getModelToken(GameServer.name), useValue: {} },
        { provide: getModelToken(HostServer.name), useValue: {} },
      ],
    }).compile();

    controller = module.get<ServersController>(ServersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns a server by id', async () => {
    const serverId = '507f1f77bcf86cd799439011';
    const server = { _id: serverId, port: 7777, game: 'ark' };
    serversService.getServerById.mockResolvedValue(server);

    await expect(controller.getServerById({ id: serverId })).resolves.toEqual(server);
    expect(serversService.getServerById).toHaveBeenCalledWith(serverId);
  });

  it('returns the admin server record by id', async () => {
    const serverId = '507f1f77bcf86cd799439011';
    const server = { _id: serverId, port: 7777, game: 'ark', rconpass: 'secret' };
    serversService.getServerById.mockResolvedValue(server);

    await expect(controller.getAdminServerById({ id: serverId })).resolves.toEqual(server);
    expect(serversService.getServerById).toHaveBeenCalledWith(serverId);
  });

  it('creates game servers in bulk', async () => {
    const payload = {
      servers: [{ host: '507f191e810c19729de860ea', port: 57500, rconport: 57501, game: 'atlas', rconpass: 'secret' }],
    };
    const created = [{ _id: 'server-1', ...payload.servers[0] }];
    serversService.createGameServers.mockResolvedValue(created);

    await expect(controller.createGameServers(payload as never)).resolves.toEqual(created);
    expect(serversService.createGameServers).toHaveBeenCalledWith(payload.servers);
  });

  it('requires server.create to bulk create game servers', () => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, ServersController.prototype.createGameServers)).toEqual([
      Permission.ServerCreate,
    ]);
  });

  it('requires admin.view to load the admin server record', () => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, ServersController.prototype.getAdminServerById)).toEqual([
      Permission.AdminView,
    ]);
  });

  it('keeps GET / registered so the list route is not captured by :id', () => {
    const methodNames = Object.getOwnPropertyNames(ServersController.prototype).filter((name) => name !== 'constructor');
    const getPaths = methodNames
      .map((name) => {
        const handler = ServersController.prototype[name as keyof ServersController];
        if (typeof handler !== 'function') {
          return undefined;
        }

        if (Reflect.getMetadata(METHOD_METADATA, handler) !== RequestMethod.GET) {
          return undefined;
        }

        return Reflect.getMetadata(PATH_METADATA, handler);
      })
      .filter((path) => path !== undefined);

    expect(getPaths).toContain('/');
    expect(getPaths).toContain(':id');
    expect(getPaths).toContain(':id/admin');
  });

  it('has no remaining controller method that looks up by port', () => {
    const methodNames = Object.getOwnPropertyNames(ServersController.prototype);

    expect(methodNames).not.toContain('getServerByPort');
    expect(controller).not.toHaveProperty('getServerByPort');

    for (const name of methodNames) {
      const handler = ServersController.prototype[name as keyof ServersController];
      if (typeof handler !== 'function') {
        continue;
      }

      expect(Reflect.getMetadata(PATH_METADATA, handler)).not.toBe(':port');
    }
  });
});
