import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PassportStrategy } from '@nestjs/passport';
import { Model } from 'mongoose';
import * as ST from 'passport-steam';

import { Permission } from '../enum/permissions.enum';
import { AdministrationUser, AdministrationUserDocument } from '../schemas/administration-user.schema';
import { UserLink, UserLinkDocument } from '../schemas/user-link.schema';
import { AuthModuleOptions, ISteamProfile, OPTIONS } from '../types/types';

const Strategy = ST.Strategy;

type SteamDone = (err: Error | null, user?: AdministrationUserDocument) => void;

@Injectable()
export class SteamStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectModel(AdministrationUser.name) private readonly userModel: Model<AdministrationUserDocument>,
    @InjectModel(UserLink.name) private readonly userLinkModel: Model<UserLinkDocument>,
    @Inject(OPTIONS) private readonly options: AuthModuleOptions
  ) {
    super({
      ...options.steamStrategy,
      passReqToCallback: true,
    });
  }

  public async validate(req: { ip?: string }, _identifier: string, profile: ISteamProfile, done: SteamDone) {
    const steamId = profile.id || profile._json?.steamid;

    if (!steamId) {
      return done(new UnauthorizedException('Steam profile is missing an id'));
    }

    const steamName = profile.displayName || profile._json?.personaname;
    const ip = req.ip || '';
    const steamProfile = this.profilePayload(profile);

    const link = await this.userLinkModel.findOne({ steamId });

    if (link) {
      link.steamName = steamName;
      link.profile = steamProfile;
      await link.save();

      const user = await this.userModel.findById(link.user);

      if (!user) {
        return done(new UnauthorizedException('Linked user was not found'));
      }

      user.lastIp = ip;
      await user.save();

      return done(null, user);
    }

    const userCount = await this.userModel.countDocuments();
    const permissions = userCount === 0 ? Object.values(Permission) : [];

    const user = await this.userModel.create({
      permissions,
      lastIp: ip,
    });

    await this.userLinkModel.create({
      user: user._id,
      provider: 'steam',
      steamId,
      steamName,
      profile: steamProfile,
    });

    return done(null, user);
  }

  private profilePayload(profile: ISteamProfile): Record<string, any> {
    return {
      ...(profile._json ?? {}),
    };
  }
}
