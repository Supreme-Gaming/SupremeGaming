import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Permission } from './enum/permissions.enum';
import { AdministrationUser, AdministrationUserDocument } from './schemas/administration-user.schema';

const NEW_ADMIN_PERMISSIONS = [
  Permission.AdminView,
  Permission.HostView,
  Permission.HostCreate,
  Permission.PaymentsRead,
  Permission.ConnectorsManage,
];

@Injectable()
export class PermissionBackfillService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PermissionBackfillService.name);

  constructor(@InjectModel(AdministrationUser.name) private readonly userModel: Model<AdministrationUserDocument>) {}

  public async onApplicationBootstrap(): Promise<void> {
    await this.backfill();
  }

  /** Rename integrations.manage, then grant missing admin permissions to the sudo admin. */
  public async backfill(): Promise<void> {
    await this.renameLegacyPermission();

    const sudoAdmin = await this.userModel.findOne().sort({ _id: 1 }).exec();

    if (!sudoAdmin) {
      return;
    }

    const permissions = sudoAdmin.permissions ?? [];
    const missing = NEW_ADMIN_PERMISSIONS.filter((permission) => !permissions.includes(permission));

    if (missing.length === 0) {
      return;
    }

    sudoAdmin.permissions = [...permissions, ...missing];
    await sudoAdmin.save();
    this.logger.log('Granted new admin permissions to the sudo admin');
  }

  private async renameLegacyPermission(): Promise<void> {
    const users = await this.userModel.find({ permissions: 'integrations.manage' }).exec();

    for (const user of users) {
      const permissions = (user.permissions ?? []).map((permission) =>
        permission === 'integrations.manage' ? Permission.ConnectorsManage : permission
      );
      user.permissions = [...new Set(permissions)];
      await user.save();
    }
  }
}
