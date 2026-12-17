import { DynamicModule, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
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
        SteamStrategy,
        JwtStrategy,
        {
          provide: OPTIONS,
          useValue: options,
        },
      ],
      exports: [PassportModule, JwtModule],
    };
  }
}
