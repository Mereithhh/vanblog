import * as crypto from 'node:crypto';
import {
  bufferToBase64Url,
  decodeCbor,
  resolveWebAuthnContext,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from './webauthn';

// Minimal CBOR encoder used solely by unit tests to build genuine WebAuthn payloads
function encodeCborInt(major: number, val: number): Buffer {
  if (val < 24) return Buffer.from([(major << 5) | val]);
  if (val < 0x100) return Buffer.from([(major << 5) | 24, val]);
  if (val < 0x10000) {
    const b = Buffer.alloc(3);
    b[0] = (major << 5) | 25;
    b.writeUInt16BE(val, 1);
    return b;
  }
  const b = Buffer.alloc(5);
  b[0] = (major << 5) | 26;
  b.writeUInt32BE(val, 1);
  return b;
}

function encodeCbor(val: any): Buffer {
  if (typeof val === 'number') {
    return val >= 0 ? encodeCborInt(0, val) : encodeCborInt(1, -1 - val);
  }
  if (Buffer.isBuffer(val)) {
    return Buffer.concat([encodeCborInt(2, val.length), val]);
  }
  if (typeof val === 'string') {
    const b = Buffer.from(val, 'utf8');
    return Buffer.concat([encodeCborInt(3, b.length), b]);
  }
  if (val instanceof Map) {
    const parts = [encodeCborInt(5, val.size)];
    for (const [k, v] of val.entries()) {
      parts.push(encodeCbor(k), encodeCbor(v));
    }
    return Buffer.concat(parts);
  }
  throw new Error('Unsupported test CBOR type');
}

function buildAttestationObject(rpId: string, credId: Buffer, coseMap: Map<any, any>, counter = 0) {
  const rpIdHash = crypto.createHash('sha256').update(rpId, 'utf8').digest();
  // flags: UP(0x01) | UV(0x04) | BE(0x08) | BS(0x10) | AT(0x40)
  const flags = Buffer.from([0x01 | 0x04 | 0x08 | 0x10 | 0x40]);
  const signCount = Buffer.alloc(4);
  signCount.writeUInt32BE(counter, 0);
  const aaguid = Buffer.alloc(16, 0);
  const credLen = Buffer.alloc(2);
  credLen.writeUInt16BE(credId.length, 0);
  const coseKeyBuf = encodeCbor(coseMap);
  const authData = Buffer.concat([rpIdHash, flags, signCount, aaguid, credLen, credId, coseKeyBuf]);

  const attObj = new Map<any, any>([
    ['fmt', 'none'],
    ['attStmt', new Map()],
    ['authData', authData],
  ]);
  return bufferToBase64Url(encodeCbor(attObj));
}

function buildAssertionAuthData(rpId: string, counter: number, flagsByte = 0x01 | 0x04) {
  const rpIdHash = crypto.createHash('sha256').update(rpId, 'utf8').digest();
  const flags = Buffer.from([flagsByte]);
  const signCount = Buffer.alloc(4);
  signCount.writeUInt32BE(counter, 0);
  return Buffer.concat([rpIdHash, flags, signCount]);
}

describe('WebAuthn cryptographic utilities', () => {
  const rpId = 'blog.example.com';
  const origin = 'https://blog.example.com';

  it('decodes CBOR maps and rejects truncated input', () => {
    const sample = new Map<any, any>([
      [1, 2],
      [3, -7],
      ['hello', Buffer.from([1, 2, 3])],
    ]);
    const decoded = decodeCbor(encodeCbor(sample));
    expect(decoded.value.get(1)).toBe(2);
    expect(decoded.value.get(3)).toBe(-7);
    expect(decoded.value.get('hello')).toEqual(Buffer.from([1, 2, 3]));
    expect(() => decodeCbor(Buffer.from([0x58, 0x10, 0x01]))).toThrow();
  });

  it('verifies real ES256 (P-256) registration and authentication end-to-end', () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'prime256v1',
    });
    const jwk = publicKey.export({ format: 'jwk' });
    const cose = new Map<any, any>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(jwk.x!, 'base64url')],
      [-3, Buffer.from(jwk.y!, 'base64url')],
    ]);

    const credId = crypto.randomBytes(32);
    const regChallenge = bufferToBase64Url(crypto.randomBytes(32));
    const regClientData = bufferToBase64Url(
      Buffer.from(JSON.stringify({ type: 'webauthn.create', challenge: regChallenge, origin })),
    );
    const attObj = buildAttestationObject(rpId, credId, cose, 1);

    const reg = verifyRegistrationResponse({
      credentialId: bufferToBase64Url(credId),
      clientDataJSON: regClientData,
      attestationObject: attObj,
      expectedChallenge: regChallenge,
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    expect(reg.algorithm).toBe(-7);
    expect(reg.deviceType).toBe('multiDevice');
    expect(reg.backedUp).toBe(true);
    expect(reg.counter).toBe(1);

    // Authentication with real signature
    const authChallenge = bufferToBase64Url(crypto.randomBytes(32));
    const authClientDataBuf = Buffer.from(
      JSON.stringify({ type: 'webauthn.get', challenge: authChallenge, origin }),
    );
    const authDataBuf = buildAssertionAuthData(rpId, 2);
    const signedData = Buffer.concat([
      authDataBuf,
      crypto.createHash('sha256').update(authClientDataBuf).digest(),
    ]);
    const signature = crypto.sign('sha256', signedData, privateKey);

    const auth = verifyAuthenticationResponse({
      clientDataJSON: bufferToBase64Url(authClientDataBuf),
      authenticatorData: bufferToBase64Url(authDataBuf),
      signature: bufferToBase64Url(signature),
      expectedChallenge: authChallenge,
      expectedOrigin: origin,
      expectedRpId: rpId,
      publicKeyJwk: reg.publicKeyJwk,
      algorithm: reg.algorithm,
      storedCounter: reg.counter,
    });
    expect(auth.verified).toBe(true);
    expect(auth.newCounter).toBe(2);

    // Clone detection: non-increasing counter must fail
    expect(() =>
      verifyAuthenticationResponse({
        clientDataJSON: bufferToBase64Url(authClientDataBuf),
        authenticatorData: bufferToBase64Url(authDataBuf),
        signature: bufferToBase64Url(signature),
        expectedChallenge: authChallenge,
        expectedOrigin: origin,
        expectedRpId: rpId,
        publicKeyJwk: reg.publicKeyJwk,
        algorithm: reg.algorithm,
        storedCounter: 2,
      }),
    ).toThrow(/counter/i);

    // Tampered signature must fail
    const badSig = Buffer.from(signature);
    badSig[badSig.length - 1] ^= 0xff;
    expect(() =>
      verifyAuthenticationResponse({
        clientDataJSON: bufferToBase64Url(authClientDataBuf),
        authenticatorData: bufferToBase64Url(authDataBuf),
        signature: bufferToBase64Url(badSig),
        expectedChallenge: authChallenge,
        expectedOrigin: origin,
        expectedRpId: rpId,
        publicKeyJwk: reg.publicKeyJwk,
        algorithm: reg.algorithm,
        storedCounter: 1,
      }),
    ).toThrow(/signature/i);
  });

  it('verifies real RS256 and EdDSA (Ed25519) keypairs', () => {
    // RS256
    const rsa = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const rsaJwk = rsa.publicKey.export({ format: 'jwk' });
    const rsaCose = new Map<any, any>([
      [1, 3],
      [3, -257],
      [-1, Buffer.from(rsaJwk.n!, 'base64url')],
      [-2, Buffer.from(rsaJwk.e!, 'base64url')],
    ]);
    const rsaCredId = crypto.randomBytes(16);
    const ch1 = bufferToBase64Url(crypto.randomBytes(32));
    const rsaReg = verifyRegistrationResponse({
      clientDataJSON: bufferToBase64Url(
        Buffer.from(JSON.stringify({ type: 'webauthn.create', challenge: ch1, origin })),
      ),
      attestationObject: buildAttestationObject(rpId, rsaCredId, rsaCose, 0),
      expectedChallenge: ch1,
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    const rsaAuthData = buildAssertionAuthData(rpId, 0);
    const rsaClientData = Buffer.from(
      JSON.stringify({ type: 'webauthn.get', challenge: ch1, origin }),
    );
    const rsaSig = crypto.sign(
      'sha256',
      Buffer.concat([rsaAuthData, crypto.createHash('sha256').update(rsaClientData).digest()]),
      rsa.privateKey,
    );
    expect(
      verifyAuthenticationResponse({
        clientDataJSON: bufferToBase64Url(rsaClientData),
        authenticatorData: bufferToBase64Url(rsaAuthData),
        signature: bufferToBase64Url(rsaSig),
        expectedChallenge: ch1,
        expectedOrigin: origin,
        expectedRpId: rpId,
        publicKeyJwk: rsaReg.publicKeyJwk,
        algorithm: rsaReg.algorithm,
        storedCounter: 0,
      }).verified,
    ).toBe(true);

    // Ed25519
    const ed = crypto.generateKeyPairSync('ed25519');
    const edJwk = ed.publicKey.export({ format: 'jwk' });
    const edCose = new Map<any, any>([
      [1, 1],
      [3, -8],
      [-1, 6],
      [-2, Buffer.from(edJwk.x!, 'base64url')],
    ]);
    const edCredId = crypto.randomBytes(16);
    const edReg = verifyRegistrationResponse({
      clientDataJSON: bufferToBase64Url(
        Buffer.from(JSON.stringify({ type: 'webauthn.create', challenge: ch1, origin })),
      ),
      attestationObject: buildAttestationObject(rpId, edCredId, edCose, 0),
      expectedChallenge: ch1,
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    const edAuthData = buildAssertionAuthData(rpId, 0);
    const edSig = crypto.sign(
      null,
      Buffer.concat([edAuthData, crypto.createHash('sha256').update(rsaClientData).digest()]),
      ed.privateKey,
    );
    expect(
      verifyAuthenticationResponse({
        clientDataJSON: bufferToBase64Url(rsaClientData),
        authenticatorData: bufferToBase64Url(edAuthData),
        signature: bufferToBase64Url(edSig),
        expectedChallenge: ch1,
        expectedOrigin: origin,
        expectedRpId: rpId,
        publicKeyJwk: edReg.publicKeyJwk,
        algorithm: edReg.algorithm,
        storedCounter: 0,
      }).verified,
    ).toBe(true);
  });

  it('resolves WebAuthn RP ID / Origin safely and rejects insecure or mismatched origins', () => {
    expect(
      resolveWebAuthnContext(
        { origin: 'https://blog.example.com', host: 'blog.example.com' },
        'https://blog.example.com',
      ),
    ).toEqual({ rpId: 'blog.example.com', origin: 'https://blog.example.com' });

    expect(
      resolveWebAuthnContext({ origin: 'http://localhost:3002', host: 'localhost:3002' }),
    ).toEqual({ rpId: 'localhost', origin: 'http://localhost:3002' });

    // Reject plain HTTP on non-localhost
    expect(() =>
      resolveWebAuthnContext({ origin: 'http://blog.example.com', host: 'blog.example.com' }),
    ).toThrow(/HTTPS/i);

    // Reject spoofed origin
    expect(() =>
      resolveWebAuthnContext({ origin: 'https://evil.example.com', host: 'blog.example.com' }),
    ).toThrow(/mismatch|match/i);
  });
});
