import { createHash, randomBytes } from 'crypto';

import { ForbiddenException, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { readCookie } from '../../config/user-auth.config';
import { AdministrationUser, AdministrationUserDocument } from './schemas/administration-user.schema';
import { UserLink, UserLinkDocument } from './schemas/user-link.schema';
import { UserRefreshToken, UserRefreshTokenDocument } from './schemas/user-refresh-token.schema';
import { AuthModuleOptions, OPTIONS } from './types/types';

export interface SessionInfo {
  id: string;
  permissions: string[];
  displayName?: string;
}

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
  exp: number;
}

interface SessionCookieOptions {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax';
  path: string;
  maxAge?: number;
}

export interface SessionResponse {
  cookie(name: string, value: string, options: SessionCookieOptions): void;
  clearCookie(name: string, options: SessionCookieOptions): void;
}

interface SessionUser {
  _id: { toString(): string };
  active?: boolean;
  permissions?: string[];
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    @InjectModel(AdministrationUser.name) private readonly userModel: Model<AdministrationUserDocument>,
    @InjectModel(UserRefreshToken.name) private readonly refreshTokenModel: Model<UserRefreshTokenDocument>,
    @InjectModel(UserLink.name) private readonly userLinkModel: Model<UserLinkDocument>,
    @Inject(OPTIONS) private readonly options: AuthModuleOptions
  ) {}

  public async sessionInfo(user: { id: string; permissions?: string[] }): Promise<SessionInfo> {
    const link = await this.userLinkModel.findOne({ user: user.id, provider: 'steam' });

    if (!link) {
      throw new UnauthorizedException('Steam link was not found');
    }

    return {
      id: user.id,
      permissions: user.permissions ?? [],
      displayName: link.steamName,
    };
  }

  public async issueSession(user: SessionUser): Promise<IssuedSession> {
    if (user.active === false) {
      throw new ForbiddenException('User is disabled');
    }

    const userId = user._id.toString();
    const accessToken = this.jwtService.sign({
      sub: userId,
      permissions: user.permissions ?? [],
    });
    const decoded = this.jwtService.decode(accessToken) as { exp: number };
    const refreshToken = await this.issueRefreshToken(userId);

    return {
      accessToken,
      refreshToken,
      exp: decoded.exp,
    };
  }

  public async refresh(request: { headers?: { cookie?: string } }): Promise<IssuedSession> {
    const raw = readCookie(request, this.options.session.refreshCookie);
    const record = await this.findUsableRefreshToken(raw);

    if (!record) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userModel.findById(record.userId);

    if (!user || user.active === false) {
      record.revoked = true;
      await record.save();
      throw new UnauthorizedException('Invalid refresh token');
    }

    record.revoked = true;
    await record.save();

    const userId = user.id != null ? String(user.id) : String(user._id);

    return this.issueSession({
      _id: { toString: () => userId },
      active: user.active,
      permissions: user.permissions ?? [],
    });
  }

  public async revokeRefresh(request: { headers?: { cookie?: string } }): Promise<void> {
    const raw = readCookie(request, this.options.session.refreshCookie);

    if (!raw) {
      return;
    }

    const record = await this.refreshTokenModel.findOne({ tokenHash: this.hashToken(raw) });

    if (!record || record.revoked) {
      return;
    }

    record.revoked = true;
    await record.save();
  }

  public successRedirect(): string | undefined {
    const redirect = this.options.session.successRedirect || this.options.session.returnOrigins[0] || undefined;

    if (!redirect) {
      this.logger.warn('No auth success redirect is configured');
    }

    return redirect;
  }

  public writeSessionCookies(response: SessionResponse, session: IssuedSession): void {
    const accessMaxAge = Math.max(0, session.exp * 1000 - Date.now());

    response.cookie(
      this.options.session.accessCookie,
      session.accessToken,
      this.cookieOptions(this.options.session.accessCookiePath, accessMaxAge)
    );
    response.cookie(
      this.options.session.refreshCookie,
      session.refreshToken,
      this.cookieOptions(this.options.session.authCookiePath, this.options.session.refreshTtlMs)
    );
  }

  public clearSessionCookies(response: SessionResponse): void {
    response.clearCookie(this.options.session.accessCookie, this.cookieOptions(this.options.session.accessCookiePath));
    response.clearCookie(this.options.session.refreshCookie, this.cookieOptions(this.options.session.authCookiePath));
  }

  private async issueRefreshToken(userId: string): Promise<string> {
    const rawToken = randomBytes(48).toString('hex');

    await this.refreshTokenModel.create({
      tokenHash: this.hashToken(rawToken),
      userId,
      expiresAt: new Date(Date.now() + this.options.session.refreshTtlMs),
      revoked: false,
    });

    return rawToken;
  }

  private async findUsableRefreshToken(raw: string | null): Promise<UserRefreshTokenDocument | null> {
    if (!raw) {
      return null;
    }

    const record = await this.refreshTokenModel.findOne({ tokenHash: this.hashToken(raw) });

    if (!record) {
      return null;
    }

    if (record.revoked) {
      await this.refreshTokenModel.updateMany({ userId: record.userId }, { revoked: true });
      return null;
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    return record;
  }

  private cookieOptions(path: string, maxAge?: number): SessionCookieOptions {
    return {
      httpOnly: true,
      secure: this.options.session.cookieSecure,
      sameSite: 'lax',
      path,
      maxAge,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
