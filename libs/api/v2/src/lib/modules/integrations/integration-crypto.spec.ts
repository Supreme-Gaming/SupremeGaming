import {
  assertIntegrationsEncryptionKey,
  decryptIntegrationPassword,
  encryptIntegrationPassword,
} from './integration-crypto';

describe('integration crypto', () => {
  const original = process.env.INTEGRATIONS_ENCRYPTION_KEY;

  beforeEach(() => {
    process.env.INTEGRATIONS_ENCRYPTION_KEY = 'test-integrations-key';
  });

  afterEach(() => {
    if (original === undefined) {
      delete process.env.INTEGRATIONS_ENCRYPTION_KEY;
    } else {
      process.env.INTEGRATIONS_ENCRYPTION_KEY = original;
    }
  });

  it('round-trips a password', () => {
    const encrypted = encryptIntegrationPassword('localdev');
    expect(encrypted).not.toContain('localdev');
    expect(decryptIntegrationPassword(encrypted)).toBe('localdev');
  });

  it('rejects a tampered ciphertext', () => {
    const encrypted = encryptIntegrationPassword('localdev');
    const [iv, tag, cipher] = encrypted.split('.');
    expect(() => decryptIntegrationPassword(`${iv}.${tag}.${cipher}aa`)).toThrow();
  });

  it('rejects a flipped ciphertext byte after canonical base64 re-encode', () => {
    const encrypted = encryptIntegrationPassword('localdev');
    const [iv, tag, cipher] = encrypted.split('.');
    const bytes = Buffer.from(cipher, 'base64');
    bytes[0] = bytes[0] ^ 0xff;
    const tampered = `${iv}.${tag}.${bytes.toString('base64')}`;

    expect(tampered.split('.')).toHaveLength(3);
    expect(Buffer.from(tampered.split('.')[2], 'base64').toString('base64')).toBe(tampered.split('.')[2]);
    expect(() => decryptIntegrationPassword(tampered)).toThrow();
  });

  it('rejects a payload that does not have exactly three parts', () => {
    const encrypted = encryptIntegrationPassword('localdev');
    expect(() => decryptIntegrationPassword(`${encrypted}.extra`)).toThrow();
  });

  it('returns iv.tag.ciphertext with a 12-byte IV', () => {
    const encrypted = encryptIntegrationPassword('localdev');
    const parts = encrypted.split('.');

    expect(parts).toHaveLength(3);
    expect(Buffer.from(parts[0], 'base64')).toHaveLength(12);
    expect(parts[1].length).toBeGreaterThan(0);
    expect(parts[2].length).toBeGreaterThan(0);
  });

  it('throws when INTEGRATIONS_ENCRYPTION_KEY is missing', () => {
    delete process.env.INTEGRATIONS_ENCRYPTION_KEY;

    expect(() => assertIntegrationsEncryptionKey()).toThrow();
    expect(() => encryptIntegrationPassword('localdev')).toThrow();
  });

  it('throws when INTEGRATIONS_ENCRYPTION_KEY is empty', () => {
    process.env.INTEGRATIONS_ENCRYPTION_KEY = '';

    expect(() => assertIntegrationsEncryptionKey()).toThrow();
    expect(() => decryptIntegrationPassword('a.b.c')).toThrow();
  });
});
