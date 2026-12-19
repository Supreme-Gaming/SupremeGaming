import { Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';

import { AuthReturnStore } from './auth-return.store';
import { AuthService } from './auth.service';
import { JwtGuard } from './guards/jwt/jwt.guard';
import { SteamGuard } from './guards/steam/steam.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService, private readonly returns: AuthReturnStore) {}

  @UseGuards(SteamGuard)
  @Get('steam')
  public async loginSteam() {
    return;
  }

  @UseGuards(SteamGuard)
  @Get('steam/return')
  public async returnCallback(@Req() request, @Res() response: Response) {
    const session = await this.authService.issueSession(request.user);

    this.authService.writeSessionCookies(response, session);

    const redirect = (await this.returns.takeReturnTo(request, response)) || this.authService.successRedirect();

    if (redirect) {
      response.redirect(redirect);
      return;
    }

    response.json({ exp: session.exp });
  }

  @Post('refresh')
  public async refresh(@Req() request, @Res() response: Response) {
    const session = await this.authService.refresh(request);

    this.authService.writeSessionCookies(response, session);
    response.json({ exp: session.exp });
  }

  @Post('logout')
  public async logout(@Req() request, @Res() response: Response) {
    await this.authService.revokeRefresh(request);
    this.authService.clearSessionCookies(response);
    response.status(204).send();
  }

  @UseGuards(JwtGuard)
  @Get('steam/info')
  public async getInfo(@Req() request: { user: { id: string; permissions?: string[] } }) {
    return this.authService.sessionInfo(request.user);
  }
}
