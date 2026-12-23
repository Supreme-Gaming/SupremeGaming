import { HoneypotConfigurationSchema } from './schemas/honeypot-configuration.schema';
import {
  connectHoneypotMongo,
  loadHoneypotConfiguration,
  saveHoneypotConfiguration,
  setHoneypotConfigurationModel,
} from './honeypot-store';

describe('honeypot configuration schema', () => {
  it('stores honeypot configurations with a unique serverId and no timestamps', () => {
    expect(HoneypotConfigurationSchema.get('collection')).toBe('honeypotConfigurations');
    expect(HoneypotConfigurationSchema.get('timestamps')).toBeFalsy();
    expect(HoneypotConfigurationSchema.path('serverId').options.unique).toBe(true);
    expect(HoneypotConfigurationSchema.path('config')).toBeDefined();
    expect(HoneypotConfigurationSchema.path('addedAt')).toBeDefined();
    expect(HoneypotConfigurationSchema.path('updatedAt')).toBeDefined();
  });
});

describe('connectHoneypotMongo', () => {
  it('throws when MONGO_URI is missing', async () => {
    await expect(connectHoneypotMongo('')).rejects.toThrow('MONGO_URI is required');
  });
});

describe('honeypot store', () => {
  it('loads config by serverId', async () => {
    const model = { findOne: jest.fn().mockResolvedValue({ serverId: '1', config: { sudoers: ['a'] } }) };
    setHoneypotConfigurationModel(model as never);

    await expect(loadHoneypotConfiguration('1')).resolves.toEqual({ sudoers: ['a'] });
    expect(model.findOne).toHaveBeenCalledWith({ serverId: '1' });
  });

  it('returns null when the server has no config', async () => {
    setHoneypotConfigurationModel({ findOne: jest.fn().mockResolvedValue(null) } as never);
    await expect(loadHoneypotConfiguration('missing')).resolves.toBeNull();
  });

  it('upserts config by serverId', async () => {
    const model = { findOneAndUpdate: jest.fn().mockResolvedValue({}) };
    setHoneypotConfigurationModel(model as never);

    await saveHoneypotConfiguration('1', { sudoers: ['a'] });

    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { serverId: '1' },
      expect.objectContaining({ serverId: '1', config: { sudoers: ['a'] } }),
      { upsert: true, new: true }
    );
  });
});
