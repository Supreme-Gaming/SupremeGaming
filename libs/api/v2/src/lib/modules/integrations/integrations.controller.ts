import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';

import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { PermissionsGuard } from '../auth/guards/permissions/permissions.guard';
import { TestIntegrationDto } from './dto/test-integration.dto';
import { UpsertIntegrationDto } from './dto/upsert-integration.dto';
import { IntegrationsService } from './integrations.service';

@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get()
  @RequirePermissions(Permission.IntegrationsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public list() {
    return this.integrationsService.list();
  }

  @Get(':key')
  @RequirePermissions(Permission.IntegrationsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public get(@Param('key') key: string) {
    return this.integrationsService.get(key);
  }

  @Put(':key')
  @RequirePermissions(Permission.IntegrationsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public upsert(@Param('key') key: string, @Body() payload: UpsertIntegrationDto) {
    return this.integrationsService.upsert(key, payload);
  }

  @Post(':key/test')
  @HttpCode(200)
  @RequirePermissions(Permission.IntegrationsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public test(@Param('key') key: string, @Body() payload: TestIntegrationDto) {
    return this.integrationsService.test(key, payload);
  }

  @Delete(':key')
  @RequirePermissions(Permission.IntegrationsManage)
  @UseGuards(JwtGuard, PermissionsGuard)
  public remove(@Param('key') key: string) {
    return this.integrationsService.remove(key);
  }
}
