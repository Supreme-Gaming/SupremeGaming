import { IntegrationSchema } from './integration.schema';

describe('Integration schema', () => {
  it('stores shop connection fields on the integrations collection', () => {
    expect(IntegrationSchema.get('collection')).toBe('integrations');
    expect(IntegrationSchema.get('timestamps')).toBe(true);
    expect(IntegrationSchema.path('key').options.unique).toBe(true);
    expect(IntegrationSchema.path('type')).toBeDefined();
    expect(IntegrationSchema.path('host')).toBeDefined();
    expect(IntegrationSchema.path('port')).toBeDefined();
    expect(IntegrationSchema.path('username')).toBeDefined();
    expect(IntegrationSchema.path('passwordEncrypted')).toBeDefined();
    expect(IntegrationSchema.path('database')).toBeDefined();
  });
});
