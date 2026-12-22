import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';

import { ObjectIdParamsDto } from '@supremegaming/common/nest';

import { ResponseDto } from '../../decorators/response-dto.decorator';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { PermissionsGuard } from '../auth/guards/permissions/permissions.guard';
import { Permission } from '../auth/enum/permissions.enum';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { MachineJwtGuard } from '../agents/guards/machine-jwt.guard';
import { AdminGameServerResponseDto } from './dto/admin-game-server-response.dto';
import { CreateGameServerDto } from './dto/create-game-server.dto';
import { CreateGameServersDto } from './dto/create-game-servers.dto';
import { ExecuteServerCommandDto } from './dto/execute-server-command.dto';
import { GameServerResponseDto } from './dto/game-server-response.dto';
import { IngestGameDataDto } from './dto/ingest-game-data.dto';
import { UpdateGameServerDto } from './dto/update-game-server.dto';
import { GameDataService } from './game-data.service';
import { GameServer } from './schemas/game-server.schema';
import { ServersService } from './servers.service';

@Controller('servers')
export class ServersController {
  constructor(private readonly service: ServersService, private readonly gameData: GameDataService) {}

  @Get()
  @ResponseDto(GameServerResponseDto)
  public getServers() {
    return this.service.getAllServers();
  }

  @Get(':id/admin')
  @ResponseDto(AdminGameServerResponseDto)
  @RequirePermissions(Permission.AdminView)
  @UseGuards(JwtGuard, PermissionsGuard)
  public getAdminServerById(@Param() params: ObjectIdParamsDto) {
    return this.service.getServerById(params.id);
  }

  @Get(':id')
  @ResponseDto(GameServerResponseDto)
  public getServerById(@Param() params: ObjectIdParamsDto) {
    return this.service.getServerById(params.id);
  }

  @RequirePermissions(Permission.Commands)
  @UseGuards(JwtGuard, PermissionsGuard)
  @Post('command')
  public async executeCommand(@Body() payload: ExecuteServerCommandDto) {
    const { command, ...rest } = payload;
    const props = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined)) as Partial<GameServer>;
    const server = await this.service.getServerByProps(props);

    return this.service.executeServerCommand(server, command);
  }

  @Post()
  @ResponseDto(GameServerResponseDto)
  @RequirePermissions(Permission.ServerCreate)
  @UseGuards(JwtGuard, PermissionsGuard)
  public createGameServer(@Body() payload: CreateGameServerDto) {
    return this.service.createGameServer(payload);
  }

  @Post('bulk')
  @ResponseDto(GameServerResponseDto)
  @RequirePermissions(Permission.ServerCreate)
  @UseGuards(JwtGuard, PermissionsGuard)
  public createGameServers(@Body() payload: CreateGameServersDto) {
    return this.service.createGameServers(payload.servers);
  }

  @Patch(':id')
  @ResponseDto(GameServerResponseDto)
  @RequirePermissions(Permission.ServerUpdate)
  @UseGuards(JwtGuard, PermissionsGuard)
  public updateGameServer(@Param() params: ObjectIdParamsDto, @Body() payload: UpdateGameServerDto) {
    return this.service.updateGameServer(params.id, payload);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermissions(Permission.ServerDelete)
  @UseGuards(JwtGuard, PermissionsGuard)
  public deleteGameServer(@Param() params: ObjectIdParamsDto) {
    return this.service.deleteGameServer(params.id);
  }

  @Post(':id/game-data')
  @UseGuards(MachineJwtGuard)
  public ingestGameData(
    @Param() params: ObjectIdParamsDto,
    @Body() payload: IngestGameDataDto,
    @Req() req: { agent: { agentId: string } }
  ) {
    return this.gameData.ingestGameData(params.id, req.agent.agentId, payload);
  }
}
