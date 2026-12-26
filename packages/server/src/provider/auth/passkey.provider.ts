import * as crypto from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PasskeyCredential } from 'src/scheme/user.schema';
import {
  bufferToBase64Url,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  WebAuthnOriginContext,
} from 'src/utils/webauthn';
import { UserProvider } from '../user/user.provider';

interface PendingChallenge {
  type: 'register' | 'login';
  challenge: string;
  userId?: number;
  rpId: string;
  origin: string;
  expiresAt: number;
}

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const MAX_PENDING_CHALLENGES = 1000;

@Injectable()
export class PasskeyProvider {
  private readonly challenges = new Map<string, PendingChallenge>();

  constructor(private readonly userProvider: UserProvider) {}

  private pruneExpired(now = Date.now()) {
    for (const [id, item] of this.challenges.entries()) {
      if (item.expiresAt <= now) {
        this.challenges.delete(id);
      }
    }
  }

  private storeChallenge(entry: Omit<PendingChallenge, 'expiresAt'>): string {
    this.pruneExpired();
    if (this.challenges.size >= MAX_PENDING_CHALLENGES) {
      const oldest = this.challenges.keys().next().value;
      if (oldest) this.challenges.delete(oldest);
    }
    const challengeId = crypto.randomBytes(24).toString('base64url');
    this.challenges.set(challengeId, {
      ...entry,
      expiresAt: Date.now() + CHALLENGE_TTL_MS,
    });
    return challengeId;
  }

  private sanitizePasskey(cred: PasskeyCredential) {
    return {
      credentialId: cred.credentialId,
      name: cred.name,
      deviceType: cred.deviceType,
      backedUp: Boolean(cred.backedUp),
      transports: Array.isArray(cred.transports) ? cred.transports : [],
      createdAt: cred.createdAt,
      lastUsedAt: cred.lastUsedAt || null,
    };
  }

  async listPasskeys(userId: number) {
    const list = await this.userProvider.listPasskeys(userId);
    return list.map((c) => this.sanitizePasskey(c));
  }

  async createRegistrationOptions(userId: number, context: WebAuthnOriginContext, rpName: string) {
    const user = await this.userProvider.getUserById(userId);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    const challenge = bufferToBase64Url(crypto.randomBytes(32));
    const challengeId = this.storeChallenge({
      type: 'register',
      challenge,
      userId,
      rpId: context.rpId,
      origin: context.origin,
    });

    const existing = await this.userProvider.listPasskeys(userId);
    const userHandle = bufferToBase64Url(Buffer.from(`vanblog-user-${user.id}`, 'utf8'));

    return {
      challengeId,
      options: {
        challenge,
        rp: {
          name: (rpName || 'VanBlog').trim() || 'VanBlog',
          id: context.rpId,
        },
        user: {
          id: userHandle,
          name: user.name,
          displayName: user.nickname || user.name,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
          { type: 'public-key', alg: -8 },
        ],
        timeout: 60000,
        attestation: 'none',
        excludeCredentials: existing.map((c) => ({
          type: 'public-key',
          id: c.credentialId,
          transports: c.transports,
        })),
        authenticatorSelection: {
          residentKey: 'preferred',
          userVerification: 'preferred',
        },
      },
    };
  }

  async verifyRegistration(
    userId: number,
    body: {
      challengeId: string;
      id?: string;
      name?: string;
      transports?: string[];
      response: {
        clientDataJSON: string;
        attestationObject: string;
      };
    },
  ) {
    this.pruneExpired();
    const challengeId = String(body?.challengeId || '').trim();
    const pending = this.challenges.get(challengeId);
    this.challenges.delete(challengeId);

    if (
      !pending ||
      pending.type !== 'register' ||
      pending.userId !== userId ||
      pending.expiresAt <= Date.now()
    ) {
      throw new BadRequestException('Passkey 注册会话已过期，请重新发起');
    }

    let verified;
    try {
      verified = verifyRegistrationResponse({
        credentialId: body?.id,
        clientDataJSON: body?.response?.clientDataJSON,
        attestationObject: body?.response?.attestationObject,
        expectedChallenge: pending.challenge,
        expectedOrigin: pending.origin,
        expectedRpId: pending.rpId,
      });
    } catch (err: any) {
      throw new BadRequestException(`Passkey 校验失败：${err?.message || '未知错误'}`);
    }

    const existingOwner = await this.userProvider.findUserByPasskeyCredentialId(
      verified.credentialId,
    );
    if (existingOwner) {
      throw new BadRequestException('该 Passkey 已绑定，请勿重复添加');
    }

    const cleanName =
      String(body?.name || '')
        .trim()
        .slice(0, 64) || 'Passkey';
    const transports = Array.isArray(body?.transports)
      ? body.transports.filter((t) => typeof t === 'string').slice(0, 8)
      : [];

    const credential: PasskeyCredential = {
      credentialId: verified.credentialId,
      publicKeyJwk: verified.publicKeyJwk,
      algorithm: verified.algorithm,
      counter: verified.counter,
      name: cleanName,
      deviceType: verified.deviceType,
      backedUp: verified.backedUp,
      transports,
      createdAt: new Date().toISOString(),
    };

    await this.userProvider.addPasskey(userId, credential);
    return this.sanitizePasskey(credential);
  }

  async renamePasskey(userId: number, credentialId: string, name: string) {
    const cleanName = String(name || '')
      .trim()
      .slice(0, 64);
    if (!cleanName) {
      throw new BadRequestException('Passkey 名称不能为空');
    }
    const updated = await this.userProvider.updatePasskey(userId, credentialId, {
      name: cleanName,
    });
    if (!updated) {
      throw new NotFoundException('未找到对应的 Passkey');
    }
    return this.sanitizePasskey(updated);
  }

  async deletePasskey(userId: number, credentialId: string) {
    const removed = await this.userProvider.removePasskey(userId, credentialId);
    if (!removed) {
      throw new NotFoundException('未找到对应的 Passkey');
    }
    return { deleted: true };
  }

  async createLoginOptions(username: string | undefined, context: WebAuthnOriginContext) {
    const challenge = bufferToBase64Url(crypto.randomBytes(32));
    const challengeId = this.storeChallenge({
      type: 'login',
      challenge,
      rpId: context.rpId,
      origin: context.origin,
    });

    const trimmedName = String(username || '').trim();
    let allowCredentials: { type: string; id: string; transports?: string[] }[] = [];

    if (trimmedName) {
      const user = await this.userProvider.getUserByName(trimmedName);
      if (user) {
        const list = await this.userProvider.listPasskeys(user.id);
        allowCredentials = list.map((c) => ({
          type: 'public-key',
          id: c.credentialId,
          transports: c.transports,
        }));
      }
    }

    return {
      challengeId,
      options: {
        challenge,
        rpId: context.rpId,
        timeout: 60000,
        userVerification: 'preferred',
        ...(allowCredentials.length > 0 ? { allowCredentials } : {}),
      },
    };
  }

  async verifyLogin(body: {
    challengeId: string;
    id: string;
    response: {
      clientDataJSON: string;
      authenticatorData: string;
      signature: string;
      userHandle?: string;
    };
  }) {
    this.pruneExpired();
    const challengeId = String(body?.challengeId || '').trim();
    const credentialId = String(body?.id || '').trim();
    const pending = this.challenges.get(challengeId);
    this.challenges.delete(challengeId);

    if (!pending || pending.type !== 'login' || pending.expiresAt <= Date.now()) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Passkey 登录会话已过期，请重试！',
      });
    }

    if (!credentialId || !body?.response) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Passkey 凭证无效！',
      });
    }

    const owner = await this.userProvider.findUserByPasskeyCredentialId(credentialId);
    if (!owner) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: '未找到匹配的 Passkey 账号！',
      });
    }

    let result;
    try {
      result = verifyAuthenticationResponse({
        clientDataJSON: body.response.clientDataJSON,
        authenticatorData: body.response.authenticatorData,
        signature: body.response.signature,
        expectedChallenge: pending.challenge,
        expectedOrigin: pending.origin,
        expectedRpId: pending.rpId,
        publicKeyJwk: owner.passkey.publicKeyJwk,
        algorithm: owner.passkey.algorithm,
        storedCounter: owner.passkey.counter,
      });
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Passkey 签名验证失败！',
      });
    }

    await this.userProvider.updatePasskey(owner.user.id, credentialId, {
      counter: result.newCounter,
      lastUsedAt: new Date().toISOString(),
    });

    return owner.user;
  }
}
