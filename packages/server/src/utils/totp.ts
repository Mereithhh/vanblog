import * as crypto from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ENC_PREFIX = 'enc:v1:';

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(input: string): Buffer {
  const cleaned = String(input || '')
    .toUpperCase()
    .replace(/[\s=-]+/g, '');
  if (!cleaned) {
    throw new Error('Empty Base32 secret');
  }

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character: ${ch}`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function generateTotpSecret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

export function generateHotpCode(secret: string, counter: number, digits = 6): string {
  const key = base32Decode(secret);
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const digest = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const mod = 10 ** digits;
  return String(binary % mod).padStart(digits, '0');
}

export function generateTotpCode(
  secret: string,
  timeMs = Date.now(),
  stepSeconds = 30,
  digits = 6,
): string {
  const step = Math.floor(timeMs / 1000 / stepSeconds);
  return generateHotpCode(secret, step, digits);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyTotpCode(
  secret: string,
  rawCode: string,
  options?: {
    timeMs?: number;
    stepSeconds?: number;
    digits?: number;
    window?: number;
    lastUsedStep?: number;
  },
): { valid: boolean; step?: number } {
  const digits = options?.digits ?? 6;
  const stepSeconds = options?.stepSeconds ?? 30;
  const window = options?.window ?? 1;
  const timeMs = options?.timeMs ?? Date.now();
  const normalized = String(rawCode || '').replace(/[\s-]+/g, '');

  if (!new RegExp(`^\\d{${digits}}$`).test(normalized)) {
    return { valid: false };
  }

  const currentStep = Math.floor(timeMs / 1000 / stepSeconds);
  for (let offset = -window; offset <= window; offset++) {
    const candidateStep = currentStep + offset;
    if (candidateStep < 0) continue;
    const expected = generateHotpCode(secret, candidateStep, digits);
    if (timingSafeStringEqual(expected, normalized)) {
      if (typeof options?.lastUsedStep === 'number' && candidateStep <= options.lastUsedStep) {
        return { valid: false };
      }
      return { valid: true, step: candidateStep };
    }
  }

  return { valid: false };
}

export function buildOtpAuthUri(params: {
  issuer: string;
  accountName: string;
  secret: string;
  digits?: number;
  period?: number;
}): string {
  const issuer = (params.issuer || 'VanBlog').trim() || 'VanBlog';
  const accountName = (params.accountName || 'admin').trim() || 'admin';
  const digits = params.digits ?? 6;
  const period = params.period ?? 30;
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}`;
  const query = new URLSearchParams({
    secret: params.secret,
    issuer,
    algorithm: 'SHA1',
    digits: String(digits),
    period: String(period),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

function deriveEncryptionKey(keyMaterial: string): Buffer {
  return crypto
    .createHash('sha256')
    .update(`vanblog:2fa:v1:${keyMaterial || ''}`)
    .digest();
}

export function encryptTwoFactorSecret(plainSecret: string, keyMaterial: string): string {
  if (!keyMaterial) {
    return plainSecret;
  }
  const key = deriveEncryptionKey(keyMaterial);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainSecret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptTwoFactorSecret(stored: string, keyMaterial: string): string {
  if (!stored) return '';
  if (!stored.startsWith(ENC_PREFIX)) {
    return stored;
  }
  const parts = stored.slice(ENC_PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted 2FA secret');
  }
  const [ivHex, tagHex, ctHex] = parts;
  const key = deriveEncryptionKey(keyMaterial);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(ctHex, 'hex')), decipher.final()]);
  return decrypted.toString('utf8');
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(8);
    let raw = '';
    for (let j = 0; j < 8; j++) {
      raw += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}

export function normalizeRecoveryCode(code: string): string {
  return String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function hashRecoveryCode(code: string): string {
  const normalized = normalizeRecoveryCode(code);
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.createHash('sha256').update(`${salt}:${normalized}`).digest('hex');
  return `${salt}:${hash}`;
}

export function verifyAndConsumeRecoveryCode(
  inputCode: string,
  storedHashes: string[],
): { valid: boolean; remaining: string[] } {
  const normalized = normalizeRecoveryCode(inputCode);
  if (normalized.length < 6 || !Array.isArray(storedHashes) || storedHashes.length === 0) {
    return { valid: false, remaining: storedHashes || [] };
  }

  let matchedIndex = -1;
  for (let i = 0; i < storedHashes.length; i++) {
    const entry = storedHashes[i];
    const [salt, expectedHash] = String(entry || '').split(':');
    if (!salt || !expectedHash) continue;
    const actualHash = crypto.createHash('sha256').update(`${salt}:${normalized}`).digest('hex');
    if (timingSafeStringEqual(actualHash, expectedHash)) {
      matchedIndex = i;
    }
  }

  if (matchedIndex === -1) {
    return { valid: false, remaining: storedHashes };
  }

  const remaining = storedHashes.filter((_, idx) => idx !== matchedIndex);
  return { valid: true, remaining };
}
