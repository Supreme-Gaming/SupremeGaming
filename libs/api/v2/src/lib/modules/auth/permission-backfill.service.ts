import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Permission } from './enum/permissions.enum';
import { AdministrationUser, AdministrationUserDocument } from './schemas/administration-user.schema';

const LEGACY_ADMIN_PERMISSIONS = [
  Permission.Commands,
  Permission.ServerCreate,
  Permission.ServerUpdate,
  Permission.ServerDelete,
  Permission.AgentManage,
];

const NEW_ADMIN_PERMISSIONS = [Permission.AdminView, Permission.HostView, Permission.HostCreate];

@Injectable()
export class PermissionBackfillService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PermissionBackfillService.name);

  constructor(
    @InjectModel(AdministrationUser.name) private readonly userModel: Model<AdministrationUserDocument>
  ) {}

  public async onApplicationBootstrap(): Promise<void> {
    await this.backfill();
  }

  /** Grant the new admin and host permissions to accounts that already hold every legacy admin permission. */
  public async backfill(): Promise<void> {
    const users = await this.userModel.find().exec();
    let updated = 0;

    for (const user of users) {
      const permissions = user.permissions ?? [];
      const hasLegacyAdmin = LEGACY_ADMIN_PERMISSIONS.every((permission) => permissions.includes(permission));

      if (!hasLegacyAdmin) {
        continue;
      }

      const missing = NEW_ADMIN_PERMISSIONS.filter((permission) => !permissions.includes(permission));

      if (missing.length === 0) {
        continue;
      }

      user.permissions = [...permissions, ...missing];
      await user.save();
      updated += 1;
    }

    if (updated > 0) {
      this.logger.log(`Granted new admin permissions to ${updated} user(s)`);
    }
  }
}
