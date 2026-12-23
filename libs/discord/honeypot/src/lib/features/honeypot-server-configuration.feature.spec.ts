import { setHoneypotConfigurationModel } from '../honeypot-store';
import { HoneypotServerConfiguration } from './honeypot-server-configuration.feature';

describe('HoneypotServerConfiguration', () => {
  it('keeps in-memory defaults when the server has no stored config', async () => {
    setHoneypotConfigurationModel({ findOne: jest.fn().mockResolvedValue(null) } as never);

    const config = await new HoneypotServerConfiguration('missing').fetch();

    expect(config.fromDb).toBe(false);
    expect(config.value).toEqual({
      serverId: 'missing',
      sudoers: [],
      honeypotChannelId: '',
      reportingChannelId: '',
      warningMessageId: undefined,
      deleteMessageSeconds: 3600,
    });
  });

  it('loads stored config by serverId', async () => {
    const stored = {
      sudoers: ['admin-role'],
      honeypotChannelId: 'channel-1',
      reportingChannelId: 'channel-2',
      warningMessageId: 'message-1',
      deleteMessageSeconds: 7200,
    };
    setHoneypotConfigurationModel({
      findOne: jest.fn().mockResolvedValue({ serverId: 'guild-1', config: stored }),
    } as never);

    const config = await new HoneypotServerConfiguration('guild-1').fetch();

    expect(config.fromDb).toBe(true);
    expect(config.value).toEqual({
      serverId: 'guild-1',
      ...stored,
    });
  });

  it('saves config by serverId', async () => {
    const model = { findOneAndUpdate: jest.fn().mockResolvedValue({}) };
    setHoneypotConfigurationModel(model as never);

    const config = new HoneypotServerConfiguration('guild-1');
    config.updateFromData({
      sudoers: ['admin-role'],
      honeypotChannelId: 'channel-1',
      reportingChannelId: 'channel-2',
      warningMessageId: 'message-1',
      deleteMessageSeconds: 7200,
    });
    await config.save();

    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { serverId: 'guild-1' },
      expect.objectContaining({
        serverId: 'guild-1',
        config: {
          sudoers: ['admin-role'],
          honeypotChannelId: 'channel-1',
          reportingChannelId: 'channel-2',
          warningMessageId: 'message-1',
          deleteMessageSeconds: 7200,
        },
      }),
      { upsert: true, new: true }
    );
  });
});
