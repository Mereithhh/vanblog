import * as crypto from 'node:crypto';
import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createSqliteConnection } from 'src/database/sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from 'src/database/sqlite/mappings';
import { createSqliteModel } from 'src/database/sqlite/model-adapter';
import { UserProvider } from 'src/provider/user/user.provider';
import { encryptPassword, makeSalt } from 'src/utils/crypto';
import { bufferToBase64Url } from 'src/utils/webauthn';
import { PasskeyProvider } from './passkey.provider';

function encodeCborInt(major: number, val: number): Buffer {
  if (val < 24) return Buffer.from([(major << 5) | val]);
  if (val < 0x100) return Buffer.from([(major << 5) | 24, val]);
  const b = Buffer.alloc(3);
  b[0] = (major << 5) | 25;
  b.writeUInt16BE(val, 1);
  return b;
}

function encodeCbor(val: any): Buffer {
  if (typeof val === 'number') {
    return val >= 0 ? encodeCborInt(0, val) : encodeCborInt(1, -1 - val);
  }
  if (Buffer.isBuffer(val)) return Buffer.concat([encodeCborInt(2, val.length), val]);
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
  throw new Error('Unsupported type');
}

function makeEs256Attestation(
  rpId: string,
  credId: Buffer,
  publicKey: crypto.KeyObject,
  counter = 0,
) {
  const jwk = publicKey.export({ format: 'jwk' });
  const cose = new Map<any, any>([
    [1, 2],
    [3, -7],
    [-1, 1],
    [-2, Buffer.from(jwk.x!, 'base64url')],
    [-3, Buffer.from(jwk.y!, 'base64url')],
  ]);
  const rpIdHash = crypto.createHash('sha256').update(rpId, 'utf8').digest();
  const flags = Buffer.from([0x01 | 0x04 | 0x08 | 0x10 | 0x40]);
  const signCount = Buffer.alloc(4);
  signCount.writeUInt32BE(counter, 0);
  const aaguid = Buffer.alloc(16, 0);
  const credLen = Buffer.alloc(2);
  credLen.writeUInt16BE(credId.length, 0);
  const authData = Buffer.concat([
    rpIdHash,
    flags,
    signCount,
    aaguid,
    credLen,
    credId,
    encodeCbor(cose),
  ]);
  return bufferToBase64Url(
    encodeCbor(
      new Map<any, any>([
        ['fmt', 'none'],
        ['attStmt', new Map()],
        ['authData', authData],
      ]),
    ),
  );
}

describe('PasskeyProvider (SQLite integration)', () => {
  let sqliteConn: ReturnType<typeof createSqliteConnection>;
  let userModel: any;
  let userProvider: UserProvider;
  let passkeyProvider: PasskeyProvider;
  const ctx = { rpId: 'blog.example.com', origin: 'https://blog.example.com' };

  beforeEach(async () => {
    sqliteConn = createSqliteConnection(':memory:');
    const userMapping = SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'User')!;
    userModel = createSqliteModel(sqliteConn.db, userMapping);
    userProvider = new UserProvider(userModel);
    passkeyProvider = new PasskeyProvider(userProvider);

    const salt = makeSalt();
    await userModel.create({
      id: 0,
      name: 'admin',
      nickname: 'Site Owner',
      type: 'admin',
      salt,
      password: encryptPassword('admin', 'pwd-hash', salt),
    });
  });

  afterEach(() => {
    sqliteConn.sqlite.close();
  });

  it('registers, lists, authenticates (discoverable + named), renames, and deletes a passkey', async () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'prime256v1',
    });
    const credId = crypto.randomBytes(32);
    const credIdB64 = bufferToBase64Url(credId);

    // 1. Register options
    const regOpt = await passkeyProvider.createRegistrationOptions(0, ctx, 'My Blog');
    expect(regOpt.options.rp.id).toBe('blog.example.com');
    expect(regOpt.options.user.name).toBe('admin');

    // 2. Register verify
    const regClientData = bufferToBase64Url(
      Buffer.from(
        JSON.stringify({
          type: 'webauthn.create',
          challenge: regOpt.options.challenge,
          origin: ctx.origin,
        }),
      ),
    );
    const created = await passkeyProvider.verifyRegistration(0, {
      challengeId: regOpt.challengeId,
      id: credIdB64,
      name: 'MacBook Touch ID',
      transports: ['internal'],
      response: {
        clientDataJSON: regClientData,
        attestationObject: makeEs256Attestation(ctx.rpId, credId, publicKey, 1),
      },
    });
    expect(created.name).toBe('MacBook Touch ID');
    expect(created.credentialId).toBe(credIdB64);

    // Duplicate registration must fail
    const regOpt2 = await passkeyProvider.createRegistrationOptions(0, ctx, 'My Blog');
    await expect(
      passkeyProvider.verifyRegistration(0, {
        challengeId: regOpt2.challengeId,
        id: credIdB64,
        response: {
          clientDataJSON: bufferToBase64Url(
            Buffer.from(
              JSON.stringify({
                type: 'webauthn.create',
                challenge: regOpt2.options.challenge,
                origin: ctx.origin,
              }),
            ),
          ),
          attestationObject: makeEs256Attestation(ctx.rpId, credId, publicKey, 1),
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    // 3. Discoverable login (no username)
    const loginOpt = await passkeyProvider.createLoginOptions(undefined, ctx);
    expect(loginOpt.options.allowCredentials).toBeUndefined();

    const authClientData = Buffer.from(
      JSON.stringify({
        type: 'webauthn.get',
        challenge: loginOpt.options.challenge,
        origin: ctx.origin,
      }),
    );
    const rpIdHash = crypto.createHash('sha256').update(ctx.rpId, 'utf8').digest();
    const signCount = Buffer.alloc(4);
    signCount.writeUInt32BE(2, 0);
    const authData = Buffer.concat([rpIdHash, Buffer.from([0x01 | 0x04]), signCount]);
    const signature = crypto.sign(
      'sha256',
      Buffer.concat([authData, crypto.createHash('sha256').update(authClientData).digest()]),
      privateKey,
    );

    const loggedInUser = await passkeyProvider.verifyLogin({
      challengeId: loginOpt.challengeId,
      id: credIdB64,
      response: {
        clientDataJSON: bufferToBase64Url(authClientData),
        authenticatorData: bufferToBase64Url(authData),
        signature: bufferToBase64Url(signature),
      },
    });
    expect(loggedInUser.id).toBe(0);
    expect(loggedInUser.name).toBe('admin');

    // Reusing the same challengeId fails (single-use)
    await expect(
      passkeyProvider.verifyLogin({
        challengeId: loginOpt.challengeId,
        id: credIdB64,
        response: {
          clientDataJSON: bufferToBase64Url(authClientData),
          authenticatorData: bufferToBase64Url(authData),
          signature: bufferToBase64Url(signature),
        },
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    // 4. Named login options include allowCredentials
    const namedOpt = await passkeyProvider.createLoginOptions('admin', ctx);
    expect(namedOpt.options.allowCredentials).toHaveLength(1);
    expect(namedOpt.options.allowCredentials?.[0].id).toBe(credIdB64);

    // 5. Rename & delete
    const renamed = await passkeyProvider.renamePasskey(0, credIdB64, 'Work MacBook');
    expect(renamed.name).toBe('Work MacBook');
    expect(renamed.lastUsedAt).toBeTruthy();

    await passkeyProvider.deletePasskey(0, credIdB64);
    expect(await passkeyProvider.listPasskeys(0)).toHaveLength(0);
    await expect(passkeyProvider.deletePasskey(0, credIdB64)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
