import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';

import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { PermissionsGuard } from '../auth/guards/permissions/permissions.guard';
import { ConnectorsService } from './connectors.service';
import { TestConnectorDto } from './dto/test-connector.dto';
import { UpsertConnectorDto } from './dto/upsert-connector.dto';

@Controller('connectors')
export class ConnectorsController {
  constructor(private readonly connectorsService: ConnectorsService) {}

  @Get()
  @RequirePermissions(Permission.ConnectorsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public list() {
    return this.connectorsService.list();
  }

  @Get(':key')
  @RequirePermissions(Permission.ConnectorsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public get(@Param('key') key: string) {
    return this.connectorsService.get(key);
  }

  @Put(':key')
  @RequirePermissions(Permission.ConnectorsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public upsert(@Param('key') key: string, @Body() payload: UpsertConnectorDto) {
    return this.connectorsService.upsert(key, payload);
  }

  @Post(':key/test')
  @HttpCode(200)
  @RequirePermissions(Permission.ConnectorsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public test(@Param('key') key: string, @Body() payload: TestConnectorDto) {
    return this.connectorsService.test(key, payload);
  }

  @Delete(':key')
  @RequirePermissions(Permission.ConnectorsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public remove(@Param('key') key: string) {
    return this.connectorsService.remove(key);
  }
}
