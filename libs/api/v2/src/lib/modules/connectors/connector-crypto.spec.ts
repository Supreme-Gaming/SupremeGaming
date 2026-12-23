import {
  assertConnectorsEncryptionKey,
  decryptSecret,
  encryptSecret,
} from './connector-crypto';

describe('connector crypto', () => {
  const original = process.env.CONNECTORS_ENCRYPTION_KEY;

  beforeEach(() => {
    process.env.CONNECTORS_ENCRYPTION_KEY = 'test-connectors-key';
  });

  afterEach(() => {
    if (original === undefined) {
      delete process.env.CONNECTORS_ENCRYPTION_KEY;
    } else {
      process.env.CONNECTORS_ENCRYPTION_KEY = original;
    }
  });

  it('round-trips a password', () => {
    const encrypted = encryptSecret('localdev');
    expect(encrypted).not.toContain('localdev');
    expect(decryptSecret(encrypted)).toBe('localdev');
  });

  it('rejects a tampered ciphertext', () => {
    const encrypted = encryptSecret('localdev');
    const [iv, tag, cipher] = encrypted.split('.');
    expect(() => decryptSecret(`${iv}.${tag}.${cipher}aa`)).toThrow();
  });

  it('rejects a flipped ciphertext byte after canonical base64 re-encode', () => {
    const encrypted = encryptSecret('localdev');
    const [iv, tag, cipher] = encrypted.split('.');
    const bytes = Buffer.from(cipher, 'base64');
    bytes[0] = bytes[0] ^ 0xff;
    const tampered = `${iv}.${tag}.${bytes.toString('base64')}`;

    expect(tampered.split('.')).toHaveLength(3);
    expect(Buffer.from(tampered.split('.')[2], 'base64').toString('base64')).toBe(tampered.split('.')[2]);
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it('rejects a payload that does not have exactly three parts', () => {
    const encrypted = encryptSecret('localdev');
    expect(() => decryptSecret(`${encrypted}.extra`)).toThrow();
  });

  it('returns iv.tag.ciphertext with a 12-byte IV', () => {
    const encrypted = encryptSecret('localdev');
    const parts = encrypted.split('.');

    expect(parts).toHaveLength(3);
    expect(Buffer.from(parts[0], 'base64')).toHaveLength(12);
    expect(parts[1].length).toBeGreaterThan(0);
    expect(parts[2].length).toBeGreaterThan(0);
  });

  it('throws when CONNECTORS_ENCRYPTION_KEY is missing', () => {
    delete process.env.CONNECTORS_ENCRYPTION_KEY;

    expect(() => assertConnectorsEncryptionKey()).toThrow();
    expect(() => encryptSecret('localdev')).toThrow();
  });

  it('throws when CONNECTORS_ENCRYPTION_KEY is empty', () => {
    process.env.CONNECTORS_ENCRYPTION_KEY = '';

    expect(() => assertConnectorsEncryptionKey()).toThrow();
    expect(() => decryptSecret('a.b.c')).toThrow();
  });
});
