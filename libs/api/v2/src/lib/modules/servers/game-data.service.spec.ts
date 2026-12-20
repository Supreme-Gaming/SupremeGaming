import { BadRequestException, ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';

import { HostServer } from '../hosts/schemas/host-server.schema';
import { IngestGameDataDto } from './dto/ingest-game-data.dto';
import { GameDataService } from './game-data.service';
import { GameServer } from './schemas/game-server.schema';
import { GameServerPlayer } from './schemas/game-server-player.schema';
import { GameServerTribe } from './schemas/game-server-tribe.schema';

describe('GameDataService', () => {
  let service: GameDataService;

  const serverId = '507f1f77bcf86cd799439011';
  const hostId = '507f191e810c19729de860ea';
  const collectedAt = '2026-08-23T07:00:00.000Z';

  const snapshot: IngestGameDataDto = {
    game: 'ark-ascended',
    collectedAt,
    players: [
      {
        playerName: 'Ada',
        level: 80,
        totalEngramPoints: 12,
        characterName: 'Ada',
        tribeId: 9,
        eosId: 'eos-1',
        playerId: 1001,
        fileCreated: collectedAt,
        fileUpdated: collectedAt,
      },
    ],
    tribes: [
      {
        name: 'Alpha',
        ownerId: 1001,
        tribeId: 9,
        tribeLogs: ['joined'],
        tribeMemberNames: ['Ada'],
        fileCreated: collectedAt,
        fileUpdated: collectedAt,
      },
    ],
  };

  const gsModel = {
    findById: jest.fn(),
    find: jest.fn(),
  };
  const hsModel = {
    findById: jest.fn(),
    find: jest.fn(),
  };
  const playerModel = {
    bulkWrite: jest.fn(),
    deleteMany: jest.fn(),
    find: jest.fn(),
  };
  const tribeModel = {
    bulkWrite: jest.fn(),
    deleteMany: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    playerModel.deleteMany.mockReturnValue({ exec: jest.fn().mockResolvedValue({ deletedCount: 0 }) });
    tribeModel.deleteMany.mockReturnValue({ exec: jest.fn().mockResolvedValue({ deletedCount: 0 }) });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GameDataService,
        { provide: getModelToken(GameServer.name), useValue: gsModel },
        { provide: getModelToken(HostServer.name), useValue: hsModel },
        { provide: getModelToken(GameServerPlayer.name), useValue: playerModel },
        { provide: getModelToken(GameServerTribe.name), useValue: tribeModel },
      ],
    }).compile();

    service = module.get(GameDataService);
  });

  it('rejects a token whose agent does not own the server', async () => {
    gsModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: serverId, host: hostId }) });
    hsModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: hostId, agentId: 'other-agent', key: 'other-agent' }),
    });

    await expect(service.ingestGameData(serverId, 'agent-1', snapshot)).rejects.toBeInstanceOf(ForbiddenException);
    expect(playerModel.bulkWrite).not.toHaveBeenCalled();
    expect(tribeModel.bulkWrite).not.toHaveBeenCalled();
  });

  it('rejects when the game server does not exist', async () => {
    gsModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await expect(service.ingestGameData(serverId, 'agent-1', snapshot)).rejects.toBeInstanceOf(NotFoundException);
    expect(hsModel.findById).not.toHaveBeenCalled();
  });

  it('accepts the agent stored as the host key when agentId names someone else', async () => {
    gsModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: serverId, host: hostId }) });
    hsModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: hostId, agentId: 'other-agent', key: 'agent-1' }),
    });
    playerModel.bulkWrite.mockResolvedValue({});
    tribeModel.bulkWrite.mockResolvedValue({});

    await expect(service.ingestGameData(serverId, 'agent-1', snapshot)).resolves.toMatchObject({
      serverId,
      players: 1,
    });
  });

  it('upserts the players and tribes in the batch', async () => {
    gsModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: serverId, host: hostId }) });
    hsModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: hostId, agentId: 'agent-1', key: 'agent-1' }),
    });
    playerModel.bulkWrite.mockResolvedValue({});
    tribeModel.bulkWrite.mockResolvedValue({});

    await expect(service.ingestGameData(serverId, 'agent-1', snapshot)).resolves.toEqual({
      serverId,
      game: 'ark-ascended',
      collectedAt,
      players: 1,
      tribes: 1,
    });

    expect(playerModel.bulkWrite).toHaveBeenCalledWith([
      expect.objectContaining({
        updateOne: expect.objectContaining({
          filter: { server: serverId, playerId: 1001 },
          upsert: true,
        }),
      }),
    ]);
    expect(playerModel.deleteMany).not.toHaveBeenCalled();
    expect(tribeModel.bulkWrite).toHaveBeenCalledWith([
      expect.objectContaining({
        updateOne: expect.objectContaining({
          filter: { server: serverId, tribeId: 9 },
          upsert: true,
        }),
      }),
    ]);
    expect(tribeModel.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects an Atlas snapshot on the per-server ingest path', async () => {
    gsModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: serverId, host: hostId, game: 'atlas' }),
    });
    hsModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: hostId, agentId: 'agent-1', key: 'agent-1' }),
    });

    await expect(
      service.ingestGameData(serverId, 'agent-1', { ...snapshot, game: 'atlas' })
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(playerModel.bulkWrite).not.toHaveBeenCalled();
    expect(tribeModel.bulkWrite).not.toHaveBeenCalled();
  });

  it('upserts only the records included in this batch', async () => {
    gsModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: serverId, host: hostId }) });
    hsModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: hostId, agentId: 'agent-1', key: 'agent-1' }),
    });
    playerModel.bulkWrite.mockResolvedValue({});
    tribeModel.bulkWrite.mockResolvedValue({});

    await service.ingestGameData(serverId, 'agent-1', { ...snapshot, tribes: [] });

    expect(playerModel.bulkWrite).toHaveBeenCalled();
    expect(tribeModel.bulkWrite).not.toHaveBeenCalled();
    expect(playerModel.deleteMany).not.toHaveBeenCalled();
    expect(tribeModel.deleteMany).not.toHaveBeenCalled();
  });

  describe('ingestClusterGameData', () => {
    const clusterKey = 'pve';
    const gridB3 = '507f1f77bcf86cd799439021';
    const gridF6 = '507f1f77bcf86cd799439022';
    const clusterServers = [
      { _id: gridB3, host: hostId, port: 27000, game: 'atlas', clusterKey, mapName: 'B3' },
      { _id: gridF6, host: hostId, port: 27001, game: 'atlas', clusterKey, mapName: 'F6' },
    ];
    const atlasSnapshot: IngestGameDataDto = {
      game: 'atlas',
      collectedAt,
      clusterKey,
      players: [
        {
          characterName: 'Ada',
          steamId: '76561198000000000',
          playerId: 1001,
          tribeId: 9,
          hostPort: '27000',
          fileUpdated: collectedAt,
        },
      ],
      tribes: [
        {
          name: 'Company',
          ownerId: 1001,
          tribeId: 9,
          tribeLogs: ['{"tid":9,"text":"Ada joined"}'],
          fileUpdated: collectedAt,
        },
      ],
    };

    const playerDocId = '507f1f77bcf86cd799439031';
    const tribeDocId = '507f1f77bcf86cd799439041';

    function mockClusterAuth(agentId = 'agent-1') {
      gsModel.find.mockReturnValue({ exec: jest.fn().mockResolvedValue(clusterServers) });
      hsModel.find.mockReturnValue({
        exec: jest.fn().mockResolvedValue([{ _id: hostId, agentId, key: agentId }]),
      });
    }

    function mockClusterReads({
      existingPlayers = [],
      clusterPlayers = [],
      existingTribes = [],
    }: {
      existingPlayers?: unknown[];
      clusterPlayers?: unknown[];
      existingTribes?: unknown[];
    } = {}) {
      playerModel.find.mockImplementation((filter: { playerId?: unknown }) => ({
        exec: jest.fn().mockResolvedValue(filter.playerId ? existingPlayers : clusterPlayers),
      }));
      tribeModel.find.mockReturnValue({ exec: jest.fn().mockResolvedValue(existingTribes) });
    }

    it('rejects a token whose agent does not own the cluster', async () => {
      gsModel.find.mockReturnValue({ exec: jest.fn().mockResolvedValue(clusterServers) });
      hsModel.find.mockReturnValue({
        exec: jest.fn().mockResolvedValue([{ _id: hostId, agentId: 'other-agent', key: 'other-agent' }]),
      });

      await expect(service.ingestClusterGameData(clusterKey, 'agent-1', atlasSnapshot)).rejects.toBeInstanceOf(
        ForbiddenException
      );
      expect(playerModel.bulkWrite).not.toHaveBeenCalled();
      expect(tribeModel.bulkWrite).not.toHaveBeenCalled();
    });

    it('rejects a snapshot whose clusterKey differs from the URL clusterKey', async () => {
      mockClusterAuth();
      mockClusterReads();
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      await expect(
        service.ingestClusterGameData(clusterKey, 'agent-1', { ...atlasSnapshot, clusterKey: 'pvp' })
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(gsModel.find).not.toHaveBeenCalled();
      expect(playerModel.bulkWrite).not.toHaveBeenCalled();
      expect(tribeModel.bulkWrite).not.toHaveBeenCalled();
    });

    it('accepts a snapshot that omits clusterKey and uses the URL clusterKey', async () => {
      mockClusterAuth();
      mockClusterReads();
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      const { clusterKey: _omitted, ...snapshotWithoutClusterKey } = atlasSnapshot;

      await expect(
        service.ingestClusterGameData(clusterKey, 'agent-1', snapshotWithoutClusterKey)
      ).resolves.toMatchObject({
        clusterKey,
        players: 1,
        tribes: 1,
      });
      expect(playerModel.bulkWrite).toHaveBeenCalled();
    });

    it('resolves hostPort to a cluster server and skips unmatched players', async () => {
      const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

      mockClusterAuth();
      mockClusterReads({
        clusterPlayers: [{ playerId: 1001, tribeId: 9, server: gridB3 }],
      });
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      await expect(
        service.ingestClusterGameData(clusterKey, 'agent-1', {
          ...atlasSnapshot,
          players: [
            atlasSnapshot.players[0],
            {
              characterName: 'Bea',
              playerId: 1002,
              tribeId: 9,
              hostPort: '27999',
              fileUpdated: collectedAt,
            },
          ],
        })
      ).resolves.toMatchObject({
        clusterKey,
        players: 1,
        tribes: 1,
      });

      expect(playerModel.find).toHaveBeenCalledWith({
        game: 'atlas',
        clusterKey,
        playerId: { $in: [1001] },
      });
      expect(playerModel.bulkWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          insertOne: {
            document: expect.objectContaining({
              server: gridB3,
              clusterKey,
              playerId: 1001,
              fileUpdated: collectedAt,
            }),
          },
        }),
      ]);
      expect(playerModel.bulkWrite.mock.calls[0][0][0].insertOne.document).not.toHaveProperty('hostPort');
      expect(warn).toHaveBeenCalledWith('Skipping Atlas player 1002 in cluster pve: unmatched hostPort 27999');
      expect(playerModel.deleteMany).not.toHaveBeenCalled();
      warn.mockRestore();
    });

    it('updates server in place when an Atlas player moves grids', async () => {
      mockClusterAuth();
      mockClusterReads({
        existingPlayers: [{ _id: playerDocId, playerId: 1001, tribeId: 9, server: gridB3 }],
        clusterPlayers: [{ playerId: 1001, tribeId: 9, server: gridF6 }],
      });
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      await service.ingestClusterGameData(clusterKey, 'agent-1', {
        ...atlasSnapshot,
        players: [{ ...atlasSnapshot.players[0], hostPort: '27001' }],
      });

      expect(playerModel.bulkWrite).toHaveBeenCalledTimes(1);
      expect(playerModel.bulkWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          updateOne: expect.objectContaining({
            filter: { _id: playerDocId },
            update: {
              $set: expect.objectContaining({
                server: gridF6,
                clusterKey,
                playerId: 1001,
              }),
            },
          }),
        }),
      ]);
    });

    it('stores Atlas players without hostPort and keeps a last known server', async () => {
      mockClusterAuth();
      mockClusterReads({
        existingPlayers: [{ _id: playerDocId, playerId: 1001, tribeId: 9, server: gridB3 }],
        clusterPlayers: [
          { playerId: 1001, tribeId: 9, server: gridB3 },
          { playerId: 1002, tribeId: 9, server: null },
        ],
      });
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      await expect(
        service.ingestClusterGameData(clusterKey, 'agent-1', {
          ...atlasSnapshot,
          players: [
            { characterName: 'Ada', playerId: 1001, tribeId: 9, fileUpdated: collectedAt },
            { characterName: 'Bea', playerId: 1002, tribeId: 9, fileUpdated: collectedAt },
          ],
        })
      ).resolves.toMatchObject({
        players: 2,
        tribes: 1,
      });

      expect(playerModel.bulkWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          updateOne: expect.objectContaining({
            filter: { _id: playerDocId },
            update: {
              $set: expect.objectContaining({
                server: gridB3,
                playerId: 1001,
                characterName: 'Ada',
              }),
            },
          }),
        }),
        expect.objectContaining({
          insertOne: {
            document: expect.objectContaining({
              server: null,
              clusterKey,
              playerId: 1002,
              characterName: 'Bea',
            }),
          },
        }),
      ]);
    });

    it('stores an Atlas tribe with a null server when no member has a grid', async () => {
      mockClusterAuth();
      mockClusterReads({
        clusterPlayers: [{ playerId: 1001, tribeId: 9, server: null }],
      });
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      await service.ingestClusterGameData(clusterKey, 'agent-1', {
        ...atlasSnapshot,
        players: [{ characterName: 'Ada', playerId: 1001, tribeId: 9, fileUpdated: collectedAt }],
      });

      expect(tribeModel.bulkWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          insertOne: {
            document: expect.objectContaining({
              server: null,
              clusterKey,
              tribeId: 9,
              ownerId: 1001,
            }),
          },
        }),
      ]);
    });

    it('sets the tribe server from the owner current player', async () => {
      mockClusterAuth();
      mockClusterReads({
        existingPlayers: [{ _id: playerDocId, playerId: 1001, tribeId: 9, server: gridB3 }],
        clusterPlayers: [
          { playerId: 1001, tribeId: 9, server: gridF6 },
          { playerId: 1002, tribeId: 9, server: gridB3 },
        ],
        existingTribes: [{ _id: tribeDocId, tribeId: 9, server: gridB3 }],
      });
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      await service.ingestClusterGameData(clusterKey, 'agent-1', atlasSnapshot);

      expect(tribeModel.bulkWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          updateOne: expect.objectContaining({
            filter: { _id: tribeDocId },
            update: {
              $set: expect.objectContaining({
                server: gridF6,
                tribeId: 9,
                tribeLogs: ['{"tid":9,"text":"Ada joined"}'],
                fileUpdated: collectedAt,
              }),
            },
          }),
        }),
      ]);
      expect(tribeModel.deleteMany).not.toHaveBeenCalled();
    });

    it('matches existing Atlas rows by clusterKey so another cluster cannot claim them', async () => {
      mockClusterAuth();
      mockClusterReads();
      playerModel.bulkWrite.mockResolvedValue({});
      tribeModel.bulkWrite.mockResolvedValue({});

      await service.ingestClusterGameData(clusterKey, 'agent-1', atlasSnapshot);

      expect(playerModel.find).toHaveBeenCalledWith({
        game: 'atlas',
        clusterKey,
        playerId: { $in: [1001] },
      });
      expect(tribeModel.find).toHaveBeenCalledWith({
        game: 'atlas',
        clusterKey,
        tribeId: { $in: [9] },
      });
      expect(playerModel.find).not.toHaveBeenCalledWith(
        expect.objectContaining({
          $or: expect.arrayContaining([{ server: null }]),
        })
      );
    });
  });
});
