import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';

import { AuthModuleOptions, OPTIONS } from '../types/types';

interface AccessTokenPayload {
  sub?: string;
  permissions?: string[];
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject(OPTIONS) options: AuthModuleOptions) {
    super(options.jwtStrategy);
  }

  public validate(payload: AccessTokenPayload) {
    if (!payload?.sub) {
      throw new UnauthorizedException();
    }

    return {
      id: payload.sub,
      permissions: Array.isArray(payload.permissions) ? payload.permissions : [],
    };
  }
}
