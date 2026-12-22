import { DynamicModule, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';
import { Redis } from 'ioredis';

import { AUTH_RETURN_REDIS, AuthReturnStore } from './auth-return.store';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PermissionBackfillService } from './permission-backfill.service';
import { SteamGuard } from './guards/steam/steam.guard';
import { AdministrationUser, AdministrationUserSchema } from './schemas/administration-user.schema';
import { UserLink, UserLinkSchema } from './schemas/user-link.schema';
import { UserRefreshToken, UserRefreshTokenSchema } from './schemas/user-refresh-token.schema';
import { JwtStrategy } from './strategies/jwt.strategy';
import { SteamStrategy } from './strategies/steam.strategy';
import { AuthModuleOptions, OPTIONS } from './types/types';

@Module({})
export class AuthModule {
  public static forRoot(options: AuthModuleOptions): DynamicModule {
    return {
      module: AuthModule,
      imports: [
        MongooseModule.forFeature([
          { name: AdministrationUser.name, schema: AdministrationUserSchema },
          { name: UserLink.name, schema: UserLinkSchema },
          { name: UserRefreshToken.name, schema: UserRefreshTokenSchema },
        ]),
        PassportModule,
        JwtModule.register(options.jwt),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        PermissionBackfillService,
        AuthReturnStore,
        SteamStrategy,
        JwtStrategy,
        SteamGuard,
        {
          provide: OPTIONS,
          useValue: options,
        },
        {
          provide: AUTH_RETURN_REDIS,
          useFactory: (authOptions: AuthModuleOptions) =>
            new Redis({
              host: authOptions.redis.host,
              port: authOptions.redis.port,
              maxRetriesPerRequest: 1,
              enableOfflineQueue: false,
            }),
          inject: [OPTIONS],
        },
      ],
      exports: [PassportModule, JwtModule],
    };
  }
}
