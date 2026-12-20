import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { AnyBulkWriteOperation, Model, Types } from 'mongoose';

import { hostAcceptsAgent } from '../hosts/host-identity';
import { HostServer, HostServerDocument } from '../hosts/schemas/host-server.schema';
import { ATLAS_GAME, hasStoredServer, isAtlasGame } from './atlas-cluster';
import { IngestGameDataDto, IngestGameDataPlayerDto, IngestGameDataTribeDto } from './dto/ingest-game-data.dto';
import { GameServer, GameServerDocument } from './schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerDocument } from './schemas/game-server-player.schema';
import { GameServerTribe, GameServerTribeDocument } from './schemas/game-server-tribe.schema';

@Injectable()
export class GameDataService {
  private readonly logger = new Logger(GameDataService.name);

  constructor(
    @InjectModel(GameServer.name) private readonly gsModel: Model<GameServerDocument>,
    @InjectModel(HostServer.name) private readonly hsModel: Model<HostServerDocument>,
    @InjectModel(GameServerPlayer.name) private readonly playerModel: Model<GameServerPlayerDocument>,
    @InjectModel(GameServerTribe.name) private readonly tribeModel: Model<GameServerTribeDocument>
  ) {}

  public async ingestGameData(serverId: string, agentId: string, snapshot: IngestGameDataDto) {
    const server = await this.gsModel.findById(serverId).exec();

    if (!server) {
      throw new NotFoundException();
    }

    const host = await this.hsModel.findById(server.host).exec();

    if (!hostAcceptsAgent(host, agentId)) {
      throw new ForbiddenException('Agent does not own this game server');
    }

    if (isAtlasGame(server.game) || isAtlasGame(snapshot.game)) {
      throw new BadRequestException('Atlas snapshots must be posted to /clusters/:clusterKey/game-data');
    }

    const collectedAt = new Date(snapshot.collectedAt);
    const serverObjectId = server._id as Types.ObjectId;

    const playerOps = snapshot.players.map((player) => ({
      updateOne: {
        filter: { server: serverObjectId, playerId: player.playerId },
        update: {
          $set: {
            server: serverObjectId,
            game: snapshot.game,
            collectedAt,
            playerName: player.playerName,
            level: player.level,
            totalEngramPoints: player.totalEngramPoints,
            characterName: player.characterName,
            tribeId: player.tribeId,
            eosId: player.eosId,
            steamId: player.steamId,
            playerId: player.playerId,
            fileCreated: player.fileCreated,
            fileUpdated: player.fileUpdated,
          },
        },
        upsert: true,
      },
    }));

    if (playerOps.length > 0) {
      await this.playerModel.bulkWrite(playerOps);
    }

    const tribeOps = snapshot.tribes.map((tribe) => ({
      updateOne: {
        filter: { server: serverObjectId, tribeId: tribe.tribeId },
        update: {
          $set: {
            server: serverObjectId,
            game: snapshot.game,
            collectedAt,
            name: tribe.name,
            ownerId: tribe.ownerId,
            tribeId: tribe.tribeId,
            tribeLogs: tribe.tribeLogs ?? [],
            tribeMemberNames: tribe.tribeMemberNames ?? [],
            fileCreated: tribe.fileCreated,
            fileUpdated: tribe.fileUpdated,
          },
        },
        upsert: true,
      },
    }));

    if (tribeOps.length > 0) {
      await this.tribeModel.bulkWrite(tribeOps);
    }

    return {
      serverId,
      game: snapshot.game,
      collectedAt: collectedAt.toISOString(),
      players: snapshot.players.length,
      tribes: snapshot.tribes.length,
    };
  }

  public async ingestClusterGameData(clusterKey: string, agentId: string, snapshot: IngestGameDataDto) {
    if (snapshot.game !== ATLAS_GAME) {
      throw new BadRequestException('Cluster ingest requires game atlas');
    }

    if (snapshot.clusterKey != null && snapshot.clusterKey !== clusterKey) {
      throw new BadRequestException('Snapshot clusterKey does not match the URL clusterKey');
    }

    const clusterServers = await this.gsModel.find({ game: ATLAS_GAME, clusterKey }).exec();

    if (clusterServers.length === 0) {
      throw new NotFoundException();
    }

    await this.assertClusterAgent(clusterServers, agentId);

    const collectedAt = new Date(snapshot.collectedAt);
    const resolvedPlayers = this.resolveClusterPlayers(clusterKey, snapshot.players, clusterServers);
    const existingPlayers =
      resolvedPlayers.length === 0
        ? []
        : await this.playerModel
            .find({
              game: ATLAS_GAME,
              clusterKey,
              playerId: { $in: resolvedPlayers.map(({ player }) => player.playerId) },
            })
            .exec();
    const existingPlayersById = indexExistingById(existingPlayers, (player) => player.playerId);

    const playerOps: AnyBulkWriteOperation<GameServerPlayer>[] = resolvedPlayers.map(({ player, server }) => {
      const existing = existingPlayersById.get(player.playerId);
      const fields = {
        server: server?._id ?? existing?.server ?? null,
        clusterKey,
        game: ATLAS_GAME,
        collectedAt,
        playerName: player.playerName,
        level: player.level,
        totalEngramPoints: player.totalEngramPoints,
        characterName: player.characterName,
        tribeId: player.tribeId,
        eosId: player.eosId,
        steamId: player.steamId,
        playerId: player.playerId,
        fileCreated: player.fileCreated,
        fileUpdated: player.fileUpdated,
      };

      if (existing) {
        return {
          updateOne: {
            filter: { _id: existing._id },
            update: { $set: fields },
          },
        };
      }

      return {
        insertOne: {
          document: fields,
        },
      };
    });

    if (playerOps.length > 0) {
      await this.playerModel.bulkWrite(playerOps);
    }

    const tribeOps = await this.clusterTribeOps(clusterKey, snapshot.tribes, collectedAt);

    if (tribeOps.length > 0) {
      await this.tribeModel.bulkWrite(tribeOps);
    }

    return {
      clusterKey,
      game: snapshot.game,
      collectedAt: collectedAt.toISOString(),
      players: resolvedPlayers.length,
      tribes: tribeOps.length,
    };
  }

  private async assertClusterAgent(clusterServers: GameServerDocument[], agentId: string): Promise<void> {
    const hostIds = [...new Set(clusterServers.map((server) => String(server.host)))];
    const hosts = await this.hsModel.find({ _id: { $in: hostIds } }).exec();

    if (!hosts.some((host) => hostAcceptsAgent(host, agentId))) {
      throw new ForbiddenException('Agent does not own this Atlas cluster');
    }
  }

  private resolveClusterPlayers(
    clusterKey: string,
    players: IngestGameDataPlayerDto[],
    clusterServers: GameServerDocument[]
  ): Array<{ player: IngestGameDataPlayerDto; server?: GameServerDocument }> {
    const resolved: Array<{ player: IngestGameDataPlayerDto; server?: GameServerDocument }> = [];

    for (const player of players) {
      if (player.hostPort == null || player.hostPort === '') {
        resolved.push({ player });
        continue;
      }

      const server = this.serverForHostPort(player.hostPort, clusterServers);

      if (!server) {
        this.logger.warn(
          `Skipping Atlas player ${player.playerId} in cluster ${clusterKey}: unmatched hostPort ${player.hostPort}`
        );
        continue;
      }

      resolved.push({ player, server });
    }

    return resolved;
  }

  private serverForHostPort(
    hostPort: string | undefined,
    clusterServers: GameServerDocument[]
  ): GameServerDocument | undefined {
    if (hostPort == null || hostPort === '') {
      return undefined;
    }

    const portNumber = Number(hostPort);

    return clusterServers.find((server) => server.port === portNumber || String(server.port) === hostPort);
  }

  private async clusterTribeOps(clusterKey: string, tribes: IngestGameDataTribeDto[], collectedAt: Date) {
    if (tribes.length === 0) {
      return [];
    }

    const clusterPlayers = await this.playerModel.find({ game: ATLAS_GAME, clusterKey }).exec();
    const existingTribes = await this.tribeModel
      .find({
        game: ATLAS_GAME,
        clusterKey,
        tribeId: { $in: tribes.map((tribe) => tribe.tribeId) },
      })
      .exec();
    const existingTribesById = indexExistingById(existingTribes, (tribe) => tribe.tribeId);
    const ops: AnyBulkWriteOperation<GameServerTribe>[] = [];

    for (const tribe of tribes) {
      const existing = existingTribesById.get(tribe.tribeId);
      const owner =
        tribe.ownerId == null ? undefined : clusterPlayers.find((player) => player.playerId === tribe.ownerId);
      const placedOwner = owner && hasStoredServer(owner.server) ? owner : undefined;
      const placedMember = clusterPlayers.find(
        (player) => player.tribeId === tribe.tribeId && hasStoredServer(player.server)
      );
      const placed = placedOwner ?? placedMember;
      const fields = {
        server: placed?.server ?? existing?.server ?? null,
        clusterKey,
        game: ATLAS_GAME,
        collectedAt,
        name: tribe.name,
        ownerId: tribe.ownerId,
        tribeId: tribe.tribeId,
        tribeLogs: tribe.tribeLogs ?? [],
        tribeMemberNames: tribe.tribeMemberNames ?? [],
        fileCreated: tribe.fileCreated,
        fileUpdated: tribe.fileUpdated,
      };

      if (existing) {
        ops.push({
          updateOne: {
            filter: { _id: existing._id },
            update: { $set: fields },
          },
        });
        continue;
      }

      ops.push({
        insertOne: {
          document: fields,
        },
      });
    }

    return ops;
  }
}

function indexExistingById<T extends { server?: unknown }>(rows: T[], idOf: (row: T) => number): Map<number, T> {
  const indexed = new Map<number, T>();

  for (const row of rows) {
    const id = idOf(row);
    const current = indexed.get(id);

    if (!current || (!hasStoredServer(current.server) && hasStoredServer(row.server))) {
      indexed.set(id, row);
    }
  }

  return indexed;
}
