import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';

import { MachineJwtGuard } from '../agents/guards/machine-jwt.guard';
import { ClusterKeyParamsDto } from './dto/cluster-key-params.dto';
import { IngestGameDataDto } from './dto/ingest-game-data.dto';
import { GameDataService } from './game-data.service';

@Controller('clusters')
export class ClustersController {
  constructor(private readonly gameData: GameDataService) {}

  @Post(':clusterKey/game-data')
  @UseGuards(MachineJwtGuard)
  public ingestGameData(
    @Param() params: ClusterKeyParamsDto,
    @Body() payload: IngestGameDataDto,
    @Req() req: { agent: { agentId: string } }
  ) {
    return this.gameData.ingestClusterGameData(params.clusterKey, req.agent.agentId, payload);
  }
}
