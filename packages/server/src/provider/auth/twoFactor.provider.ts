import * as crypto from 'node:crypto';
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserProvider } from '../user/user.provider';
import {
  buildOtpAuthUri,
  decryptTwoFactorSecret,
  encryptTwoFactorSecret,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyAndConsumeRecoveryCode,
  verifyTotpCode,
} from 'src/utils/totp';

interface PendingLoginChallenge {
  userId: number;
  expiresAt: number;
  attempts: number;
}

interface PendingSetupState {
  secret: string;
  expiresAt: number;
}

const LOGIN_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const SETUP_TTL_MS = 10 * 60 * 1000;
const MAX_CHALLENGE_ATTEMPTS = 5;
const MAX_PENDING_CHALLENGES = 1000;

@Injectable()
export class TwoFactorProvider {
  private readonly loginChallenges = new Map<string, PendingLoginChallenge>();
  private readonly pendingSetups = new Map<number, PendingSetupState>();

  constructor(private readonly userProvider: UserProvider) {}

  private getKeyMaterial(): string {
    return String((global as any).jwtSecret || '');
  }

  private pruneExpired(now = Date.now()) {
    for (const [token, entry] of this.loginChallenges.entries()) {
      if (entry.expiresAt <= now) {
        this.loginChallenges.delete(token);
      }
    }
    for (const [userId, entry] of this.pendingSetups.entries()) {
      if (entry.expiresAt <= now) {
        this.pendingSetups.delete(userId);
      }
    }
  }

  createLoginChallenge(userId: number): string {
    this.pruneExpired();
    if (this.loginChallenges.size >= MAX_PENDING_CHALLENGES) {
      const oldestKey = this.loginChallenges.keys().next().value;
      if (oldestKey) {
        this.loginChallenges.delete(oldestKey);
      }
    }
    const token = crypto.randomBytes(32).toString('base64url');
    this.loginChallenges.set(token, {
      userId,
      expiresAt: Date.now() + LOGIN_CHALLENGE_TTL_MS,
      attempts: 0,
    });
    return token;
  }

  async verifyLoginChallenge(challengeToken: string, rawCode: string) {
    this.pruneExpired();
    const token = String(challengeToken || '').trim();
    const code = String(rawCode || '').trim();
    if (!token || !code) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: '请输入两步验证码或恢复码！',
      });
    }

    const challenge = this.loginChallenges.get(token);
    if (!challenge || challenge.expiresAt <= Date.now()) {
      this.loginChallenges.delete(token);
      throw new UnauthorizedException({
        statusCode: 401,
        message: '验证会话已过期，请重新输入账号密码登录！',
      });
    }

    if (challenge.attempts >= MAX_CHALLENGE_ATTEMPTS) {
      this.loginChallenges.delete(token);
      throw new UnauthorizedException({
        statusCode: 401,
        message: '验证码错误次数过多，请重新登录！',
      });
    }

    const user = await this.userProvider.getUserById(challenge.userId);
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      this.loginChallenges.delete(token);
      throw new UnauthorizedException({
        statusCode: 401,
        message: '验证会话无效，请重新登录！',
      });
    }

    const ok = await this.verifyUserCodeAndPersist(user, code);
    if (!ok) {
      challenge.attempts += 1;
      if (challenge.attempts >= MAX_CHALLENGE_ATTEMPTS) {
        this.loginChallenges.delete(token);
      }
      throw new UnauthorizedException({
        statusCode: 401,
        message: '两步验证码或恢复码错误！',
      });
    }

    this.loginChallenges.delete(token);
    return user;
  }

  private async verifyUserCodeAndPersist(user: any, code: string): Promise<boolean> {
    const secret = decryptTwoFactorSecret(user.twoFactorSecret, this.getKeyMaterial());
    const totpResult = verifyTotpCode(secret, code, {
      lastUsedStep: typeof user.twoFactorLastStep === 'number' ? user.twoFactorLastStep : undefined,
    });

    if (totpResult.valid) {
      await this.userProvider.updateTwoFactorUsage(user.id, {
        lastStep: totpResult.step,
      });
      return true;
    }

    const storedHashes = Array.isArray(user.twoFactorRecoveryCodes)
      ? user.twoFactorRecoveryCodes
      : [];
    const recoveryResult = verifyAndConsumeRecoveryCode(code, storedHashes);
    if (recoveryResult.valid) {
      await this.userProvider.updateTwoFactorUsage(user.id, {
        recoveryCodes: recoveryResult.remaining,
      });
      return true;
    }

    return false;
  }

  async getStatus(userId: number) {
    const user = await this.userProvider.getUserById(userId);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }
    const enabled = Boolean(user.twoFactorEnabled && user.twoFactorSecret);
    const recoveryCodesRemaining =
      enabled && Array.isArray(user.twoFactorRecoveryCodes)
        ? user.twoFactorRecoveryCodes.length
        : 0;
    return {
      enabled,
      recoveryCodesRemaining,
      username: user.name,
    };
  }

  async beginSetup(userId: number, issuer: string) {
    this.pruneExpired();
    const user = await this.userProvider.getUserById(userId);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }
    if (user.twoFactorEnabled && user.twoFactorSecret) {
      throw new BadRequestException('当前账号已启用两步验证，请先关闭后再重新绑定');
    }

    const secret = generateTotpSecret(20);
    this.pendingSetups.set(userId, {
      secret,
      expiresAt: Date.now() + SETUP_TTL_MS,
    });

    const resolvedIssuer = (issuer || 'VanBlog').trim() || 'VanBlog';
    const otpauthUrl = buildOtpAuthUri({
      issuer: resolvedIssuer,
      accountName: user.name,
      secret,
    });

    return {
      secret,
      otpauthUrl,
      issuer: resolvedIssuer,
      accountName: user.name,
    };
  }

  async confirmSetup(userId: number, rawCode: string) {
    this.pruneExpired();
    const pending = this.pendingSetups.get(userId);
    if (!pending || pending.expiresAt <= Date.now()) {
      this.pendingSetups.delete(userId);
      throw new BadRequestException('绑定会话已过期，请重新生成二维码');
    }

    const result = verifyTotpCode(pending.secret, rawCode);
    if (!result.valid) {
      throw new BadRequestException('6 位验证码不正确，请核对验证器时间后重试');
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryHashes = recoveryCodes.map(hashRecoveryCode);
    const encryptedSecret = encryptTwoFactorSecret(pending.secret, this.getKeyMaterial());

    await this.userProvider.setTwoFactor(userId, {
      enabled: true,
      secret: encryptedSecret,
      recoveryCodes: recoveryHashes,
      lastStep: result.step,
    });
    this.pendingSetups.delete(userId);

    return {
      enabled: true,
      recoveryCodes,
      recoveryCodesRemaining: recoveryCodes.length,
    };
  }

  async disable(userId: number, browserPassword: string, code: string) {
    const user = await this.userProvider.getUserById(userId);
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new BadRequestException('当前账号未启用两步验证');
    }

    const passwordValid = await this.userProvider.verifyPasswordById(userId, browserPassword);
    if (!passwordValid) {
      throw new UnauthorizedException('当前账号密码错误');
    }

    const codeValid = await this.verifyUserCodeAndPersist(user, code);
    if (!codeValid) {
      throw new UnauthorizedException('两步验证码或恢复码错误');
    }

    await this.userProvider.clearTwoFactor(userId);
    return {
      enabled: false,
      recoveryCodesRemaining: 0,
    };
  }

  async regenerateRecoveryCodes(userId: number, browserPassword: string, code: string) {
    const user = await this.userProvider.getUserById(userId);
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new BadRequestException('当前账号未启用两步验证');
    }

    const passwordValid = await this.userProvider.verifyPasswordById(userId, browserPassword);
    if (!passwordValid) {
      throw new UnauthorizedException('当前账号密码错误');
    }

    const codeValid = await this.verifyUserCodeAndPersist(user, code);
    if (!codeValid) {
      throw new UnauthorizedException('两步验证码或恢复码错误');
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryHashes = recoveryCodes.map(hashRecoveryCode);
    await this.userProvider.updateTwoFactorUsage(userId, {
      recoveryCodes: recoveryHashes,
    });

    return {
      recoveryCodes,
      recoveryCodesRemaining: recoveryCodes.length,
    };
  }
}
