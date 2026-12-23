import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

/** Throws when INTEGRATIONS_ENCRYPTION_KEY is missing or empty. */
export function assertIntegrationsEncryptionKey(): void {
  requireIntegrationsEncryptionKey();
}

/** Encrypts a donation-shop password as iv.tag.ciphertext base64 parts. */
export function encryptIntegrationPassword(plain: string): string {
  const key = deriveEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('base64')}.${tag.toString('base64')}.${ciphertext.toString('base64')}`;
}

/** Decrypts an iv.tag.ciphertext payload. Throws if the payload was tampered with. */
export function decryptIntegrationPassword(payload: string): string {
  const key = deriveEncryptionKey();
  const parts = payload.split('.');

  if (parts.length !== 3) {
    throw new Error('Invalid encrypted integration password payload');
  }

  const [ivPart, tagPart, cipherPart] = parts;

  if (!ivPart || !tagPart || !cipherPart) {
    throw new Error('Invalid encrypted integration password payload');
  }

  const decipher = createDecipheriv(ALGORITHM, key, decodeBase64Part(ivPart));
  decipher.setAuthTag(decodeBase64Part(tagPart));

  return Buffer.concat([
    decipher.update(decodeBase64Part(cipherPart)),
    decipher.final(),
  ]).toString('utf8');
}

function decodeBase64Part(part: string): Buffer {
  const decoded = Buffer.from(part, 'base64');

  if (decoded.toString('base64') !== part) {
    throw new Error('Invalid encrypted integration password payload');
  }

  return decoded;
}

function requireIntegrationsEncryptionKey(): string {
  const secret = process.env.INTEGRATIONS_ENCRYPTION_KEY;

  if (!secret) {
    throw new Error('INTEGRATIONS_ENCRYPTION_KEY is missing or empty');
  }

  return secret;
}

function deriveEncryptionKey(): Buffer {
  return createHash('sha256').update(requireIntegrationsEncryptionKey()).digest();
}
