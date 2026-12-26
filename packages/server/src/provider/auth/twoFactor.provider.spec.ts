import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { createSqliteConnection } from 'src/database/sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from 'src/database/sqlite/mappings';
import { createSqliteModel } from 'src/database/sqlite/model-adapter';
import { UserProvider } from 'src/provider/user/user.provider';
import { encryptPassword, makeSalt } from 'src/utils/crypto';
import { generateTotpCode } from 'src/utils/totp';
import { TwoFactorProvider } from './twoFactor.provider';

describe('TwoFactorProvider (SQLite integration)', () => {
  let sqliteConn: ReturnType<typeof createSqliteConnection>;
  let userModel: any;
  let userProvider: UserProvider;
  let twoFactorProvider: TwoFactorProvider;
  const browserPassword = 'browser-hashed-password-admin';

  beforeEach(async () => {
    (global as any).jwtSecret = 'test-jwt-secret-key-for-2fa';
    sqliteConn = createSqliteConnection(':memory:');
    const userMapping = SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'User')!;
    userModel = createSqliteModel(sqliteConn.db, userMapping);
    userProvider = new UserProvider(userModel);
    twoFactorProvider = new TwoFactorProvider(userProvider);

    const salt = makeSalt();
    await userModel.create({
      id: 0,
      name: 'admin',
      type: 'admin',
      salt,
      password: encryptPassword('admin', browserPassword, salt),
    });
  });

  afterEach(() => {
    sqliteConn.sqlite.close();
  });

  it('completes setup, TOTP login, replay rejection, recovery code login, regeneration, and disable', async () => {
    const initialStatus = await twoFactorProvider.getStatus(0);
    expect(initialStatus).toEqual({
      enabled: false,
      recoveryCodesRemaining: 0,
      username: 'admin',
    });

    const setup = await twoFactorProvider.beginSetup(0, 'Test Blog');
    expect(setup.secret.length).toBeGreaterThanOrEqual(32);
    expect(setup.otpauthUrl).toContain('otpauth://totp/');
    expect(setup.otpauthUrl).toContain(setup.secret);

    // Reject wrong code on confirm
    await expect(twoFactorProvider.confirmSetup(0, '000000')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    const now = Date.now();
    const setupCode = generateTotpCode(setup.secret, now - 30_000);
    const confirmed = await twoFactorProvider.confirmSetup(0, setupCode);
    expect(confirmed.enabled).toBe(true);
    expect(confirmed.recoveryCodes).toHaveLength(8);

    // Persisted status
    const enabledStatus = await twoFactorProvider.getStatus(0);
    expect(enabledStatus.enabled).toBe(true);
    expect(enabledStatus.recoveryCodesRemaining).toBe(8);

    // Login challenge with next TOTP code succeeds
    const challenge1 = twoFactorProvider.createLoginChallenge(0);
    const currentCode = generateTotpCode(setup.secret, now);
    const verifiedUser = await twoFactorProvider.verifyLoginChallenge(challenge1, currentCode);
    expect(verifiedUser.id).toBe(0);

    // Challenge token is single-use
    await expect(
      twoFactorProvider.verifyLoginChallenge(challenge1, currentCode),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    // Replaying same TOTP step on a new challenge must fail
    const challenge2 = twoFactorProvider.createLoginChallenge(0);
    await expect(
      twoFactorProvider.verifyLoginChallenge(challenge2, currentCode),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    // Login using a recovery code succeeds and consumes it
    const recoveryCode = confirmed.recoveryCodes[0];
    const verifiedByRecovery = await twoFactorProvider.verifyLoginChallenge(
      challenge2,
      recoveryCode,
    );
    expect(verifiedByRecovery.id).toBe(0);
    const afterRecoveryStatus = await twoFactorProvider.getStatus(0);
    expect(afterRecoveryStatus.recoveryCodesRemaining).toBe(7);

    // Reusing the same recovery code must fail
    const challenge3 = twoFactorProvider.createLoginChallenge(0);
    await expect(
      twoFactorProvider.verifyLoginChallenge(challenge3, recoveryCode),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    // Regenerate recovery codes requires valid password + code
    await expect(
      twoFactorProvider.regenerateRecoveryCodes(0, 'wrong-password', confirmed.recoveryCodes[1]),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    const regen = await twoFactorProvider.regenerateRecoveryCodes(
      0,
      browserPassword,
      confirmed.recoveryCodes[1],
    );
    expect(regen.recoveryCodes).toHaveLength(8);
    expect(regen.recoveryCodesRemaining).toBe(8);

    // Disable 2FA requires valid password + code
    const disabled = await twoFactorProvider.disable(0, browserPassword, regen.recoveryCodes[0]);
    expect(disabled.enabled).toBe(false);
    expect((await twoFactorProvider.getStatus(0)).enabled).toBe(false);
  });

  it('locks out a login challenge after too many failed attempts', async () => {
    const setup = await twoFactorProvider.beginSetup(0, 'Test Blog');
    const setupCode = generateTotpCode(setup.secret, Date.now() - 30_000);
    await twoFactorProvider.confirmSetup(0, setupCode);

    const challenge = twoFactorProvider.createLoginChallenge(0);
    for (let i = 0; i < 5; i++) {
      await expect(
        twoFactorProvider.verifyLoginChallenge(challenge, '000000'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    }

    // Even a valid code now fails because the challenge was invalidated
    const validCode = generateTotpCode(setup.secret, Date.now());
    await expect(
      twoFactorProvider.verifyLoginChallenge(challenge, validCode),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
