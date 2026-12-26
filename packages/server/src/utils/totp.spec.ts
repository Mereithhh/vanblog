import {
  base32Decode,
  base32Encode,
  buildOtpAuthUri,
  decryptTwoFactorSecret,
  encryptTwoFactorSecret,
  generateHotpCode,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpSecret,
  hashRecoveryCode,
  verifyAndConsumeRecoveryCode,
  verifyTotpCode,
} from './totp';

describe('TOTP & 2FA utilities', () => {
  // RFC 4226 / RFC 6238 public ASCII test vector "12345678901234567890"
  const rfcTestVector = base32Encode(Buffer.from('12345678901234567890', 'ascii'));

  it('encodes and decodes Base32 round-trip', () => {
    expect(base32Encode(Buffer.from('foobar', 'ascii'))).toBe('MZXW6YTBOI');
    const raw = Buffer.from('12345678901234567890', 'ascii');
    const encoded = base32Encode(raw);
    expect(encoded).toHaveLength(32);
    expect(base32Decode(encoded).equals(raw)).toBe(true);
    const spaced = encoded.toLowerCase().replace(/(.{4})/g, '$1-');
    expect(base32Decode(spaced).equals(raw)).toBe(true);
    expect(() => base32Decode('INVALID!@#')).toThrow();
  });

  it('matches RFC 4226 HOTP test vectors', () => {
    const expected = [
      '755224',
      '287082',
      '359152',
      '969429',
      '338314',
      '254676',
      '287922',
      '162583',
      '399871',
      '520489',
    ];
    expected.forEach((code, counter) => {
      expect(generateHotpCode(rfcTestVector, counter, 6)).toBe(code);
    });
  });

  it('matches RFC 6238 SHA1 TOTP test vectors', () => {
    expect(generateTotpCode(rfcTestVector, 59 * 1000, 30, 8)).toBe('94287082');
    expect(generateTotpCode(rfcTestVector, 1111111109 * 1000, 30, 8)).toBe('07081804');
    expect(generateTotpCode(rfcTestVector, 1234567890 * 1000, 30, 8)).toBe('89005924');
  });

  it('verifies TOTP within ±1 step window and blocks replay of same or older step', () => {
    const secret = generateTotpSecret();
    const baseTime = 1_700_000_000_000;
    const prevCode = generateTotpCode(secret, baseTime - 30_000);
    const currCode = generateTotpCode(secret, baseTime);
    const nextCode = generateTotpCode(secret, baseTime + 30_000);
    const oldCode = generateTotpCode(secret, baseTime - 90_000);

    const r1 = verifyTotpCode(secret, prevCode, { timeMs: baseTime });
    expect(r1.valid).toBe(true);
    expect(typeof r1.step).toBe('number');

    const r2 = verifyTotpCode(secret, currCode, { timeMs: baseTime });
    expect(r2.valid).toBe(true);

    // Replaying the same step must fail
    const replay = verifyTotpCode(secret, currCode, {
      timeMs: baseTime,
      lastUsedStep: r2.step,
    });
    expect(replay.valid).toBe(false);

    // Using an older step after a newer step must fail
    const olderReplay = verifyTotpCode(secret, prevCode, {
      timeMs: baseTime,
      lastUsedStep: r2.step,
    });
    expect(olderReplay.valid).toBe(false);

    // Next step succeeds
    const r3 = verifyTotpCode(secret, nextCode, {
      timeMs: baseTime,
      lastUsedStep: r2.step,
    });
    expect(r3.valid).toBe(true);

    // Out-of-window code fails
    expect(verifyTotpCode(secret, oldCode, { timeMs: baseTime }).valid).toBe(false);
    expect(verifyTotpCode(secret, 'abcdef', { timeMs: baseTime }).valid).toBe(false);
  });

  it('builds a valid otpauth URI compatible with Google Authenticator', () => {
    const uri = buildOtpAuthUri({
      issuer: 'My VanBlog',
      accountName: 'admin',
      secret: 'JBSWY3DPEHPK3PXP',
    });
    expect(uri).toContain('otpauth://totp/My%20VanBlog:admin?');
    expect(uri).toContain('secret=JBSWY3DPEHPK3PXP');
    expect(uri).toContain('issuer=My+VanBlog');
    expect(uri).toContain('digits=6');
    expect(uri).toContain('period=30');
  });

  it('encrypts and decrypts 2FA secret with AES-256-GCM and rejects tampering', () => {
    const secret = generateTotpSecret();
    const keyMaterial = 'super-secret-jwt-key';
    const encrypted = encryptTwoFactorSecret(secret, keyMaterial);
    expect(encrypted.startsWith('enc:v1:')).toBe(true);
    expect(encrypted).not.toContain(secret);
    expect(decryptTwoFactorSecret(encrypted, keyMaterial)).toBe(secret);

    // Wrong key rejects
    expect(() => decryptTwoFactorSecret(encrypted, 'wrong-key')).toThrow();
    // Plaintext backward compatibility
    expect(decryptTwoFactorSecret(secret, keyMaterial)).toBe(secret);
  });

  it('generates, hashes, verifies, and consumes single-use recovery codes', () => {
    const codes = generateRecoveryCodes(8);
    expect(codes).toHaveLength(8);
    expect(codes.every((c) => /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c))).toBe(true);

    const hashes = codes.map(hashRecoveryCode);
    // Case-insensitive and hyphen-insensitive
    const input = codes[2].toLowerCase().replace('-', '');
    const firstTry = verifyAndConsumeRecoveryCode(input, hashes);
    expect(firstTry.valid).toBe(true);
    expect(firstTry.remaining).toHaveLength(7);

    // Reuse must fail
    const secondTry = verifyAndConsumeRecoveryCode(codes[2], firstTry.remaining);
    expect(secondTry.valid).toBe(false);
    expect(secondTry.remaining).toHaveLength(7);
  });
});
