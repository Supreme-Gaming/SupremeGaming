import { loadHoneypotConfiguration, saveHoneypotConfiguration } from '../honeypot-store';

export interface HoneypotServerConfigurationProperties {
  serverId?: string;
  sudoers: string[];
  honeypotChannelId: string;
  reportingChannelId: string;
  warningMessageId?: string;
  deleteMessageSeconds: number;
}

export class HoneypotServerConfiguration {
  public fromDb = false;

  private readonly serverId: string;

  private _config: HoneypotServerConfigurationProperties = {
    sudoers: [],
    honeypotChannelId: '',
    reportingChannelId: '',
    warningMessageId: undefined,
    deleteMessageSeconds: 3600,
  };

  constructor(serverId: string) {
    if (!serverId) throw new Error('No server ID provided.');
    this.serverId = serverId;
    this._config.serverId = serverId;
  }

  public get value(): HoneypotServerConfigurationProperties {
    return { ...this._config };
  }

  public updateFromData(data: Partial<HoneypotServerConfigurationProperties>): void {
    if (data.sudoers !== undefined) this._config.sudoers = data.sudoers;
    if (data.honeypotChannelId !== undefined) this._config.honeypotChannelId = data.honeypotChannelId;
    if (data.reportingChannelId !== undefined) this._config.reportingChannelId = data.reportingChannelId;
    if (data.warningMessageId !== undefined) this._config.warningMessageId = data.warningMessageId;
    if (data.deleteMessageSeconds !== undefined) this._config.deleteMessageSeconds = data.deleteMessageSeconds;
  }

  public async fetch(): Promise<this> {
    try {
      const storedConfig = await loadHoneypotConfiguration(this.serverId);

      if (storedConfig) {
        this.fromDb = true;
        const stored = storedConfig as Partial<HoneypotServerConfigurationProperties>;

        this._config = {
          ...this._config,
          sudoers: stored.sudoers ?? this._config.sudoers,
          honeypotChannelId: stored.honeypotChannelId ?? this._config.honeypotChannelId,
          reportingChannelId: stored.reportingChannelId ?? this._config.reportingChannelId,
          warningMessageId: stored.warningMessageId,
          deleteMessageSeconds: stored.deleteMessageSeconds ?? this._config.deleteMessageSeconds,
        };
      }

      return this;
    } catch (err) {
      console.error('[Honeypot] Error fetching server configuration:', err);
      throw new Error('Error fetching honeypot server configuration.');
    }
  }

  public async save(): Promise<void> {
    try {
      await saveHoneypotConfiguration(this.serverId, {
        sudoers: this._config.sudoers,
        honeypotChannelId: this._config.honeypotChannelId,
        reportingChannelId: this._config.reportingChannelId,
        warningMessageId: this._config.warningMessageId,
        deleteMessageSeconds: this._config.deleteMessageSeconds,
      });
    } catch (err) {
      console.error('[Honeypot] Error saving server configuration:', err);
      throw new Error('Error saving honeypot server configuration.');
    }
  }
}
