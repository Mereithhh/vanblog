import { describe, expect, it } from 'vitest';
import { arrayBufferToBase64Url, base64UrlToUint8Array } from './webauthn';

describe('WebAuthn base64url helpers', () => {
  it('round-trips arbitrary bytes via base64url without padding', () => {
    const input = new Uint8Array([0, 1, 2, 251, 252, 253, 254, 255, 42, 99]);
    const encoded = arrayBufferToBase64Url(input);
    expect(encoded).not.toContain('+');
    expect(encoded).not.toContain('/');
    expect(encoded).not.toContain('=');

    const decoded = base64UrlToUint8Array(encoded);
    expect(Array.from(decoded)).toEqual(Array.from(input));
  });
});
