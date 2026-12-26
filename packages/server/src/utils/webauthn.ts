import * as crypto from 'node:crypto';

export interface CosePublicKeyResult {
  jwk: Record<string, any>;
  algorithm: number;
}

export interface ParsedAuthenticatorData {
  rpIdHash: Buffer;
  flags: number;
  up: boolean;
  uv: boolean;
  be: boolean;
  bs: boolean;
  at: boolean;
  ed: boolean;
  signCount: number;
  aaguid?: Buffer;
  credentialId?: Buffer;
  credentialPublicKey?: CosePublicKeyResult;
}

export interface WebAuthnOriginContext {
  rpId: string;
  origin: string;
}

const MAX_CBOR_DEPTH = 16;
const MAX_CBOR_ITEMS = 256;

export function bufferToBase64Url(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf).toString('base64url');
}

export function base64UrlToBuffer(input: string): Buffer {
  const normalized = String(input || '').trim();
  if (!normalized || !/^[A-Za-z0-9_-]+={0,2}$/.test(normalized)) {
    throw new Error('Invalid base64url string');
  }
  return Buffer.from(normalized, 'base64url');
}

function timingSafeBufferEqual(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function readCborArg(
  buf: Buffer,
  offset: number,
  additional: number,
): { value: number; next: number } {
  if (additional < 24) {
    return { value: additional, next: offset };
  }
  if (additional === 24) {
    if (offset + 1 > buf.length) throw new Error('Truncated CBOR uint8');
    return { value: buf.readUInt8(offset), next: offset + 1 };
  }
  if (additional === 25) {
    if (offset + 2 > buf.length) throw new Error('Truncated CBOR uint16');
    return { value: buf.readUInt16BE(offset), next: offset + 2 };
  }
  if (additional === 26) {
    if (offset + 4 > buf.length) throw new Error('Truncated CBOR uint32');
    return { value: buf.readUInt32BE(offset), next: offset + 4 };
  }
  if (additional === 27) {
    if (offset + 8 > buf.length) throw new Error('Truncated CBOR uint64');
    const hi = buf.readUInt32BE(offset);
    const lo = buf.readUInt32BE(offset + 4);
    const num = hi * 0x100000000 + lo;
    if (!Number.isSafeInteger(num)) throw new Error('CBOR uint64 exceeds safe integer');
    return { value: num, next: offset + 8 };
  }
  throw new Error(`Unsupported CBOR additional info: ${additional}`);
}

/**
 * Minimal RFC 8949 CBOR decoder sufficient for WebAuthn attestationObject and COSE keys.
 */
export function decodeCbor(
  buf: Buffer,
  startOffset = 0,
  depth = 0,
): { value: any; offset: number } {
  if (depth > MAX_CBOR_DEPTH) {
    throw new Error('CBOR nesting depth exceeded');
  }
  if (startOffset >= buf.length) {
    throw new Error('Unexpected end of CBOR buffer');
  }

  const initial = buf[startOffset];
  const major = initial >>> 5;
  const additional = initial & 0x1f;
  let offset = startOffset + 1;

  if (major === 0) {
    const { value, next } = readCborArg(buf, offset, additional);
    return { value, offset: next };
  }
  if (major === 1) {
    const { value, next } = readCborArg(buf, offset, additional);
    return { value: -1 - value, offset: next };
  }
  if (major === 2) {
    const { value: len, next } = readCborArg(buf, offset, additional);
    if (next + len > buf.length) throw new Error('Truncated CBOR byte string');
    return { value: Buffer.from(buf.subarray(next, next + len)), offset: next + len };
  }
  if (major === 3) {
    const { value: len, next } = readCborArg(buf, offset, additional);
    if (next + len > buf.length) throw new Error('Truncated CBOR text string');
    return { value: buf.subarray(next, next + len).toString('utf8'), offset: next + len };
  }
  if (major === 4) {
    const { value: len, next } = readCborArg(buf, offset, additional);
    if (len > MAX_CBOR_ITEMS) throw new Error('CBOR array too large');
    offset = next;
    const arr: any[] = [];
    for (let i = 0; i < len; i++) {
      const item = decodeCbor(buf, offset, depth + 1);
      arr.push(item.value);
      offset = item.offset;
    }
    return { value: arr, offset };
  }
  if (major === 5) {
    const { value: len, next } = readCborArg(buf, offset, additional);
    if (len > MAX_CBOR_ITEMS) throw new Error('CBOR map too large');
    offset = next;
    const map = new Map<any, any>();
    for (let i = 0; i < len; i++) {
      const k = decodeCbor(buf, offset, depth + 1);
      const v = decodeCbor(buf, k.offset, depth + 1);
      map.set(k.value, v.value);
      offset = v.offset;
    }
    return { value: map, offset };
  }
  if (major === 6) {
    const { next } = readCborArg(buf, offset, additional);
    return decodeCbor(buf, next, depth + 1);
  }
  if (major === 7) {
    if (additional === 20) return { value: false, offset };
    if (additional === 21) return { value: true, offset };
    if (additional === 22) return { value: null, offset };
    if (additional === 23) return { value: undefined, offset };
    if (additional === 24) {
      if (offset + 1 > buf.length) throw new Error('Truncated CBOR simple value');
      return { value: buf.readUInt8(offset), offset: offset + 1 };
    }
    throw new Error(`Unsupported CBOR simple/float type: ${additional}`);
  }

  throw new Error(`Unsupported CBOR major type: ${major}`);
}

export function coseKeyToJwk(coseKey: Map<any, any>): CosePublicKeyResult {
  if (!(coseKey instanceof Map)) {
    throw new Error('COSE public key must be a CBOR map');
  }

  const kty = coseKey.get(1);
  const alg = coseKey.get(3);

  // EC2 (ES256, P-256)
  if (kty === 2) {
    const crv = coseKey.get(-1);
    const x = coseKey.get(-2);
    const y = coseKey.get(-3);
    if (alg !== -7 || crv !== 1 || !Buffer.isBuffer(x) || !Buffer.isBuffer(y)) {
      throw new Error('Unsupported EC COSE key parameters (expected ES256 / P-256)');
    }
    if (x.length !== 32 || y.length !== 32) {
      throw new Error('Invalid P-256 coordinate length');
    }
    const jwk = {
      kty: 'EC',
      crv: 'P-256',
      x: bufferToBase64Url(x),
      y: bufferToBase64Url(y),
    };
    // Validate key structure with Node crypto
    crypto.createPublicKey({ key: jwk as any, format: 'jwk' });
    return { jwk, algorithm: -7 };
  }

  // RSA (RS256)
  if (kty === 3) {
    const n = coseKey.get(-1);
    const e = coseKey.get(-2);
    if (alg !== -257 || !Buffer.isBuffer(n) || !Buffer.isBuffer(e)) {
      throw new Error('Unsupported RSA COSE key parameters (expected RS256)');
    }
    const jwk = {
      kty: 'RSA',
      n: bufferToBase64Url(n),
      e: bufferToBase64Url(e),
    };
    crypto.createPublicKey({ key: jwk as any, format: 'jwk' });
    return { jwk, algorithm: -257 };
  }

  // OKP (EdDSA / Ed25519)
  if (kty === 1) {
    const crv = coseKey.get(-1);
    const x = coseKey.get(-2);
    if (alg !== -8 || crv !== 6 || !Buffer.isBuffer(x) || x.length !== 32) {
      throw new Error('Unsupported OKP COSE key parameters (expected EdDSA / Ed25519)');
    }
    const jwk = {
      kty: 'OKP',
      crv: 'Ed25519',
      x: bufferToBase64Url(x),
    };
    crypto.createPublicKey({ key: jwk as any, format: 'jwk' });
    return { jwk, algorithm: -8 };
  }

  throw new Error(`Unsupported COSE key type: ${kty}`);
}

export function parseAuthenticatorData(buf: Buffer): ParsedAuthenticatorData {
  if (!Buffer.isBuffer(buf) || buf.length < 37) {
    throw new Error('Authenticator data is too short');
  }

  const rpIdHash = Buffer.from(buf.subarray(0, 32));
  const flags = buf[32];
  const signCount = buf.readUInt32BE(33);

  const parsed: ParsedAuthenticatorData = {
    rpIdHash,
    flags,
    up: Boolean(flags & 0x01),
    uv: Boolean(flags & 0x04),
    be: Boolean(flags & 0x08),
    bs: Boolean(flags & 0x10),
    at: Boolean(flags & 0x40),
    ed: Boolean(flags & 0x80),
    signCount,
  };

  if (parsed.at) {
    let offset = 37;
    if (offset + 18 > buf.length) {
      throw new Error('Attested credential data is truncated');
    }
    parsed.aaguid = Buffer.from(buf.subarray(offset, offset + 16));
    offset += 16;
    const credIdLen = buf.readUInt16BE(offset);
    offset += 2;
    if (credIdLen === 0 || offset + credIdLen > buf.length) {
      throw new Error('Credential ID length out of bounds');
    }
    parsed.credentialId = Buffer.from(buf.subarray(offset, offset + credIdLen));
    offset += credIdLen;

    const decodedKey = decodeCbor(buf, offset);
    parsed.credentialPublicKey = coseKeyToJwk(decodedKey.value);
  }

  return parsed;
}

function isLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1' || lower === '[::1]' || lower === '::1';
}

function extractHostname(hostHeader?: string): string {
  if (!hostHeader) return '';
  const first = String(hostHeader).split(',')[0].trim();
  if (!first) return '';
  try {
    return new URL(`http://${first}`).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function resolveWebAuthnContext(
  headers: Record<string, any>,
  configuredBaseUrl?: string,
): WebAuthnOriginContext {
  const rawOrigin = String(headers?.origin || '').trim();
  let parsedOrigin: URL | null = null;

  if (rawOrigin) {
    try {
      parsedOrigin = new URL(rawOrigin);
    } catch {
      throw new Error('Invalid Origin header');
    }
  } else {
    const rawHost = headers?.['x-forwarded-host'] || headers?.host || '';
    const proto = String(headers?.['x-forwarded-proto'] || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (!rawHost) {
      throw new Error('Missing Origin and Host headers');
    }
    try {
      parsedOrigin = new URL(
        `${proto === 'http' ? 'http' : 'https'}://${String(rawHost).split(',')[0].trim()}`,
      );
    } catch {
      throw new Error('Invalid Host header');
    }
  }

  const hostname = parsedOrigin.hostname.toLowerCase();
  if (
    parsedOrigin.protocol !== 'https:' &&
    !(parsedOrigin.protocol === 'http:' && isLoopbackHost(hostname))
  ) {
    throw new Error('Passkey requires HTTPS or localhost');
  }

  const allowedHosts = new Set<string>();
  const reqHost = extractHostname(headers?.host);
  const fwdHost = extractHostname(headers?.['x-forwarded-host']);
  if (reqHost) allowedHosts.add(reqHost);
  if (fwdHost) allowedHosts.add(fwdHost);
  if (configuredBaseUrl) {
    try {
      allowedHosts.add(new URL(configuredBaseUrl).hostname.toLowerCase());
    } catch {
      // ignore invalid baseUrl
    }
  }

  if (allowedHosts.size > 0 && !allowedHosts.has(hostname)) {
    throw new Error('Origin hostname does not match server host');
  }

  return {
    rpId: hostname,
    origin: parsedOrigin.origin,
  };
}

export function verifyRegistrationResponse(params: {
  credentialId?: string;
  clientDataJSON: string;
  attestationObject: string;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): {
  credentialId: string;
  publicKeyJwk: Record<string, any>;
  algorithm: number;
  counter: number;
  backedUp: boolean;
  deviceType: 'singleDevice' | 'multiDevice';
} {
  const clientDataBuf = base64UrlToBuffer(params.clientDataJSON);
  let clientData: any;
  try {
    clientData = JSON.parse(clientDataBuf.toString('utf8'));
  } catch {
    throw new Error('Invalid clientDataJSON');
  }

  if (clientData.type !== 'webauthn.create') {
    throw new Error('Unexpected WebAuthn ceremony type');
  }
  if (
    !clientData.challenge ||
    !timingSafeBufferEqual(
      Buffer.from(String(clientData.challenge), 'utf8'),
      Buffer.from(params.expectedChallenge, 'utf8'),
    )
  ) {
    throw new Error('WebAuthn challenge mismatch');
  }
  if (clientData.origin !== params.expectedOrigin) {
    throw new Error('WebAuthn origin mismatch');
  }

  const attestationBuf = base64UrlToBuffer(params.attestationObject);
  const decodedAtt = decodeCbor(attestationBuf, 0);
  if (!(decodedAtt.value instanceof Map)) {
    throw new Error('Invalid attestationObject');
  }
  const authDataBuf = decodedAtt.value.get('authData');
  if (!Buffer.isBuffer(authDataBuf)) {
    throw new Error('Missing authData in attestationObject');
  }

  const authData = parseAuthenticatorData(authDataBuf);
  const expectedRpIdHash = crypto.createHash('sha256').update(params.expectedRpId, 'utf8').digest();
  if (!timingSafeBufferEqual(authData.rpIdHash, expectedRpIdHash)) {
    throw new Error('WebAuthn rpIdHash mismatch');
  }
  if (!authData.up) {
    throw new Error('User presence flag is not set');
  }
  if (!authData.at || !authData.credentialId || !authData.credentialPublicKey) {
    throw new Error('Missing attested credential data');
  }

  const extractedId = bufferToBase64Url(authData.credentialId);
  if (params.credentialId && params.credentialId !== extractedId) {
    throw new Error('Credential ID mismatch');
  }

  return {
    credentialId: extractedId,
    publicKeyJwk: authData.credentialPublicKey.jwk,
    algorithm: authData.credentialPublicKey.algorithm,
    counter: authData.signCount,
    backedUp: authData.bs,
    deviceType: authData.be ? 'multiDevice' : 'singleDevice',
  };
}

export function verifyAuthenticationResponse(params: {
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
  publicKeyJwk: Record<string, any>;
  algorithm: number;
  storedCounter: number;
}): { verified: boolean; newCounter: number } {
  const clientDataBuf = base64UrlToBuffer(params.clientDataJSON);
  let clientData: any;
  try {
    clientData = JSON.parse(clientDataBuf.toString('utf8'));
  } catch {
    throw new Error('Invalid clientDataJSON');
  }

  if (clientData.type !== 'webauthn.get') {
    throw new Error('Unexpected WebAuthn ceremony type');
  }
  if (
    !clientData.challenge ||
    !timingSafeBufferEqual(
      Buffer.from(String(clientData.challenge), 'utf8'),
      Buffer.from(params.expectedChallenge, 'utf8'),
    )
  ) {
    throw new Error('WebAuthn challenge mismatch');
  }
  if (clientData.origin !== params.expectedOrigin) {
    throw new Error('WebAuthn origin mismatch');
  }

  const authDataBuf = base64UrlToBuffer(params.authenticatorData);
  const authData = parseAuthenticatorData(authDataBuf);
  const expectedRpIdHash = crypto.createHash('sha256').update(params.expectedRpId, 'utf8').digest();
  if (!timingSafeBufferEqual(authData.rpIdHash, expectedRpIdHash)) {
    throw new Error('WebAuthn rpIdHash mismatch');
  }
  if (!authData.up) {
    throw new Error('User presence flag is not set');
  }

  const clientDataHash = crypto.createHash('sha256').update(clientDataBuf).digest();
  const signedData = Buffer.concat([authDataBuf, clientDataHash]);
  const signatureBuf = base64UrlToBuffer(params.signature);
  const publicKey = crypto.createPublicKey({ key: params.publicKeyJwk as any, format: 'jwk' });

  let verified = false;
  if (params.algorithm === -7 || params.algorithm === -257) {
    verified = crypto.verify('sha256', signedData, publicKey, signatureBuf);
  } else if (params.algorithm === -8) {
    verified = crypto.verify(null, signedData, publicKey, signatureBuf);
  } else {
    throw new Error(`Unsupported WebAuthn algorithm: ${params.algorithm}`);
  }

  if (!verified) {
    throw new Error('WebAuthn signature verification failed');
  }

  // Clone detection per WebAuthn spec section 7.2 step 21
  if (params.storedCounter > 0 || authData.signCount > 0) {
    if (authData.signCount <= params.storedCounter) {
      throw new Error('Authenticator signature counter did not increase');
    }
  }

  return {
    verified: true,
    newCounter: authData.signCount,
  };
}
