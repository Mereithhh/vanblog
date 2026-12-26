import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UpdateUserDto } from 'src/types/user.dto';
import { PasskeyCredential, User, UserDocument } from 'src/scheme/user.schema';
import { Collaborator } from 'src/types/collaborator';
import { encryptPassword, makeSalt, washPassword } from 'src/utils/crypto';

@Injectable()
export class UserProvider {
  logger = new Logger(UserProvider.name);
  constructor(@InjectModel('User') private userModel: Model<UserDocument>) {}
  async getUser(isList?: boolean) {
    if (isList) {
      return await this.userModel.findOne({ id: 0 }, { id: 1, name: 1, nickname: 1 });
    }
    return await this.userModel.findOne({ id: 0 }).exec();
  }

  async getUserById(id: number) {
    return await this.userModel.findOne({ id }).exec();
  }

  async verifyPasswordById(id: number, browserPassword: string): Promise<boolean> {
    if (!browserPassword) return false;
    const user = await this.getUserById(id);
    if (!user) return false;
    const expected = encryptPassword(user.name, browserPassword, user.salt);
    return Boolean(expected && user.password === expected);
  }

  async setTwoFactor(
    id: number,
    data: {
      enabled: boolean;
      secret: string;
      recoveryCodes: string[];
      lastStep?: number;
    },
  ) {
    return await this.userModel
      .updateOne(
        { id },
        {
          twoFactorEnabled: data.enabled,
          twoFactorSecret: data.secret,
          twoFactorRecoveryCodes: data.recoveryCodes,
          twoFactorLastStep: data.lastStep,
        },
      )
      .exec();
  }

  async updateTwoFactorUsage(
    id: number,
    data: {
      lastStep?: number;
      recoveryCodes?: string[];
    },
  ) {
    const patch: Record<string, any> = {};
    if (typeof data.lastStep === 'number') {
      patch.twoFactorLastStep = data.lastStep;
    }
    if (Array.isArray(data.recoveryCodes)) {
      patch.twoFactorRecoveryCodes = data.recoveryCodes;
    }
    if (Object.keys(patch).length === 0) return;
    return await this.userModel.updateOne({ id }, patch).exec();
  }

  async clearTwoFactor(id: number) {
    return await this.userModel
      .updateOne(
        { id },
        {
          twoFactorEnabled: false,
          twoFactorSecret: '',
          twoFactorRecoveryCodes: [],
          twoFactorLastStep: null,
        },
      )
      .exec();
  }

  async getUserByName(name: string) {
    return await this.userModel.findOne({ name }).exec();
  }

  async listPasskeys(userId: number): Promise<PasskeyCredential[]> {
    const user = await this.getUserById(userId);
    const raw = (user as any)?._doc || user;
    return Array.isArray(raw?.passkeys) ? raw.passkeys : [];
  }

  async findUserByPasskeyCredentialId(
    credentialId: string,
  ): Promise<{ user: any; passkey: PasskeyCredential } | null> {
    if (!credentialId) return null;
    const users = await this.userModel.find({}).exec();
    for (const user of users || []) {
      const raw = (user as any)?._doc || user;
      const passkeys: PasskeyCredential[] = Array.isArray(raw?.passkeys) ? raw.passkeys : [];
      const found = passkeys.find((p) => p?.credentialId === credentialId);
      if (found) {
        return { user, passkey: found };
      }
    }
    return null;
  }

  async addPasskey(userId: number, credential: PasskeyCredential) {
    const current = await this.listPasskeys(userId);
    const next = [...current, credential];
    await this.userModel.updateOne({ id: userId }, { passkeys: next }).exec();
    return credential;
  }

  async updatePasskey(
    userId: number,
    credentialId: string,
    patch: Partial<PasskeyCredential>,
  ): Promise<PasskeyCredential | null> {
    const current = await this.listPasskeys(userId);
    const idx = current.findIndex((p) => p?.credentialId === credentialId);
    if (idx === -1) return null;
    const updated: PasskeyCredential = { ...current[idx], ...patch };
    const next = current.map((p, i) => (i === idx ? updated : p));
    await this.userModel.updateOne({ id: userId }, { passkeys: next }).exec();
    return updated;
  }

  async removePasskey(userId: number, credentialId: string): Promise<boolean> {
    const current = await this.listPasskeys(userId);
    const next = current.filter((p) => p?.credentialId !== credentialId);
    if (next.length === current.length) return false;
    await this.userModel.updateOne({ id: userId }, { passkeys: next }).exec();
    return true;
  }
  async washUserWithSalt() {
    // 如果没加盐的老版本，给改成带加盐的。
    const users = await this.userModel.find({
      $or: [
        {
          salt: '',
        },
        {
          salt: { $exists: false },
        },
      ],
    });
    if (users && users.length > 0) {
      this.logger.log(`老版本清洗密码未加盐用户 ${users.length} 人`);
      for (const user of users) {
        const salt = makeSalt();
        const newPassword = washPassword(user.name, user.password, salt);
        await this.userModel.updateOne({ id: user.id }, { password: newPassword, salt });
      }
    }
  }

  async validateUser(name: string, password: string) {
    const user = await this.userModel.findOne({ name });
    if (!user) {
      return null;
    } else {
      const result = await this.userModel
        .findOne({ name, password: encryptPassword(name, password, user.salt) })
        .exec();
      if (result) {
        this.updateSalt(result, password);
      }
      return result;
    }
  }

  async updateSalt(user: User, passwordInput: string) {
    const newSalt = makeSalt();
    await this.userModel.updateOne(
      { id: user.id },
      {
        salt: newSalt,
        password: encryptPassword(user.name, passwordInput, newSalt),
      },
    );
  }

  async updateUser(updateUserDto: UpdateUserDto) {
    const currUser = await this.getUser();

    if (!currUser) {
      throw new NotFoundException();
    } else {
      return this.userModel
        .updateOne(
          { id: currUser.id },
          {
            ...updateUserDto,
            password: encryptPassword(updateUserDto.name, updateUserDto.password, currUser.salt),
          },
        )
        .exec();
    }
  }
  async getNewId() {
    const [lastUser] = await this.userModel.find({}).sort({ id: -1 }).limit(1);
    if (!lastUser) {
      return 1;
    } else {
      return lastUser.id + 1;
    }
  }
  async getCollaboratorByName(name: string) {
    return await this.userModel.findOne({ name: name, type: 'collaborator' });
  }
  async getCollaboratorById(id: number) {
    return await this.userModel.findOne({ id, type: 'collaborator' });
  }
  async getAllCollaborators(isList?: boolean) {
    if (isList) {
      return await this.userModel.find(
        { type: 'collaborator' },
        { id: 1, name: 1, nickname: 1, _id: 0 },
      );
    }
    return await this.userModel.find(
      { type: 'collaborator' },
      { id: 1, name: 1, nickname: 1, permissions: 1, _id: 1 },
    );
  }

  async createCollaborator(collaboratorDto: Collaborator) {
    const { name } = collaboratorDto;
    const oldData = await this.getCollaboratorByName(name);
    if (oldData) {
      throw new ForbiddenException('已有为该用户名的协作者，不可重复创建！');
    }
    const salt = makeSalt();
    return await this.userModel.create({
      id: await this.getNewId(),
      type: 'collaborator',
      name,
      nickname: collaboratorDto.nickname,
      permissions: collaboratorDto.permissions || [],
      password: encryptPassword(collaboratorDto.name, collaboratorDto.password, salt),
      salt,
    });
  }
  async updateCollaborator(collaboratorDto: Collaborator) {
    const { name } = collaboratorDto;
    const oldData = await this.getCollaboratorByName(name);
    if (!oldData) {
      throw new ForbiddenException('没有此协作者！无法更新！');
    }
    const salt = makeSalt();
    return await this.userModel.updateOne(
      {
        id: oldData.id,
        type: 'collaborator',
      },
      {
        nickname: collaboratorDto.nickname ?? oldData.nickname,
        permissions: collaboratorDto.permissions || oldData.permissions,
        ...(collaboratorDto.password
          ? {
              password: encryptPassword(collaboratorDto.name, collaboratorDto.password, salt),
              salt,
            }
          : {}),
      },
    );
  }
  async deleteCollaborator(id: number) {
    await this.userModel.deleteOne({ id: id, type: 'collaborator' });
  }
}
