import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { hostAcceptsAgent } from '../hosts/host-identity';
import { HostServer, HostServerDocument } from '../hosts/schemas/host-server.schema';
import { IngestGameDataDto } from './dto/ingest-game-data.dto';
import { GameServer, GameServerDocument } from './schemas/game-server.schema';
import { GameServerPlayer, GameServerPlayerDocument } from './schemas/game-server-player.schema';
import { GameServerTribe, GameServerTribeDocument } from './schemas/game-server-tribe.schema';

@Injectable()
export class GameDataService {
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
}
