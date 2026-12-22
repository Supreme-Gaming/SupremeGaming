import { Collection, Message } from 'discord.js';

import { TicketStore } from '../ticket-store';

export class TicketServerConfiguration {
  private _config: DiscordTicketServerConfigurationProperties = {
    category: 'tickets',
    notifyRole: 'admin',
    sudoers: [],
    notifiers: [],
    templateMessage: '',
    permissionOverrides: [],
    logChannelId: '',
  };
  public fromDb = false;
  constructor(serverId: string) {
    if (serverId) {
      this._config.serverId = serverId;
    } else {
      throw new Error('No server ID provided.');
    }
  }

  public set category(response: Collection<string, Message>) {
    this._config.category = response.first().content;
    this._config.serverId = response.first().guild.id;
  }

  public set notifyRole(response: Collection<string, Message>) {
    this._config.notifyRole = response.first().cleanContent.replace('@', '');
    this._config.serverId = response.first().guild.id;
  }

  public get value() {
    return { ...this._config };
  }

  public updateFromModalData(data: Partial<DiscordTicketServerConfigurationProperties>) {
    if (data.category !== undefined) this._config.category = data.category;
    if (data.notifyRole !== undefined) this._config.notifyRole = data.notifyRole;
    if (data.sudoers !== undefined) this._config.sudoers = data.sudoers;
    if (data.notifiers !== undefined) this._config.notifiers = data.notifiers;
    if (data.templateMessage !== undefined) this._config.templateMessage = data.templateMessage;
    if (data.permissionOverrides !== undefined) this._config.permissionOverrides = data.permissionOverrides;
    if (data.logChannelId !== undefined) this._config.logChannelId = data.logChannelId;
  }

  public async save() {
    try {
      return await TicketStore.fromConnection().saveConfiguration(this._config.serverId, {
        category: this._config.category,
        notifyRole: this._config.notifyRole,
        sudoers: this._config.sudoers,
        notifiers: this._config.notifiers,
        templateMessage: this._config.templateMessage,
        permissionOverrides: this._config.permissionOverrides,
        logChannelId: this._config.logChannelId,
      });
    } catch (err) {
      console.log(err);
      throw new Error('Error saving ticket server configuration.');
    }
  }

  public async fetch() {
    try {
      const configFromDb = (await TicketStore.fromConnection().loadConfiguration(
        this._config.serverId
      )) as Partial<DiscordTicketServerConfigurationProperties> | null;

      if (configFromDb) {
        this.fromDb = true;
        // Merge the database config with the current config, preserving serverId
        this._config = {
          ...this._config,
          category: configFromDb.category || this._config.category,
          notifyRole: configFromDb.notifyRole || this._config.notifyRole,
          sudoers: configFromDb.sudoers || this._config.sudoers,
          notifiers: configFromDb.notifiers || this._config.notifiers,
          templateMessage: configFromDb.templateMessage || this._config.templateMessage,
          permissionOverrides: configFromDb.permissionOverrides || this._config.permissionOverrides,
          logChannelId: configFromDb.logChannelId || this._config.logChannelId,
        };
      }

      return this;
    } catch (err) {
      console.log(err);
      throw new Error('Error getting server configuration from database');
    }
  }
}

export interface DiscordTicketServerConfigurationProperties {
  category: string;
  notifyRole: string;
  serverId?: string;
  sudoers: string[];
  notifiers: string[];
  templateMessage: string;
  permissionOverrides: string[];
  logChannelId: string;
}
