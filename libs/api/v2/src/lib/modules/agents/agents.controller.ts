import { Body, Controller, Logger, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';

import { machineAuthConfig } from '../../config/machine-auth.config';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { PermissionsGuard } from '../auth/guards/permissions/permissions.guard';
import { AgentsService } from './agents.service';
import { MACHINE_AGENT_REQUEST_KEY, MachineJwtGuard } from './guards/machine-jwt.guard';

const registrationTokenGuards = machineAuthConfig.devOpenRegistration ? [] : [JwtGuard, PermissionsGuard];

@Controller('agents')
export class AgentsController {
  private readonly logger = new Logger(AgentsController.name);

  constructor(private readonly agentsService: AgentsService) {
    if (machineAuthConfig.devOpenRegistration) {
      this.logger.warn('DEV_OPEN_REGISTRATION=true — POST /agents/registration-tokens is unauthenticated');
    }
  }

  @Post('registration-tokens')
  @RequirePermissions(Permission.AgentManage)
  @UseGuards(...registrationTokenGuards)
  async createRegistrationToken(@Body() body: { agentId: string; labels?: Record<string, string> }, @Req() req: any) {
    const userId = req.user?.id || 'unknown';
    return this.agentsService.createRegistrationToken(body.agentId, userId);
  }

  @Post('register')
  async register(@Body() body: { registrationToken: string; agentId: string }) {
    return this.agentsService.register(body.registrationToken, body.agentId);
  }

  @Post('token/access')
  @UseGuards(MachineJwtGuard)
  renewAccess(@Req() request: { [MACHINE_AGENT_REQUEST_KEY]?: { agentId: string } }) {
    const agentId = request[MACHINE_AGENT_REQUEST_KEY]?.agentId;

    if (!agentId) {
      throw new UnauthorizedException('Invalid access token');
    }

    return this.agentsService.renewAccessToken(agentId);
  }

  @Post('token/refresh')
  async refreshTokens(@Body() body: { refreshToken: string; agentId: string }) {
    return this.agentsService.refreshTokens(body.refreshToken, body.agentId);
  }
}
