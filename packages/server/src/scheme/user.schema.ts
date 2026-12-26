import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { Permission } from 'src/types/access/access';
export type UserType = 'admin' | 'collaborator';
export type UserDocument = User & Document;

export interface PasskeyCredential {
  credentialId: string;
  publicKeyJwk: Record<string, any>;
  algorithm: number;
  counter: number;
  name: string;
  deviceType: 'singleDevice' | 'multiDevice';
  backedUp: boolean;
  transports?: string[];
  createdAt: string;
  lastUsedAt?: string;
}

@Schema()
export class User extends Document {
  @Prop({ index: true, unique: true })
  id: number;

  @Prop({ index: true })
  name: string;

  @Prop()
  password: string;

  @Prop({
    default: () => {
      return new Date();
    },
  })
  createdAt: Date;

  @Prop({ index: true })
  type: UserType;

  @Prop()
  nickname?: string;

  @Prop()
  permissions?: Permission[];

  @Prop({ index: true })
  salt: string;

  @Prop({ default: false })
  twoFactorEnabled?: boolean;

  @Prop()
  twoFactorSecret?: string;

  @Prop()
  twoFactorRecoveryCodes?: string[];

  @Prop()
  twoFactorLastStep?: number;

  @Prop({ type: [Object], default: [] })
  passkeys?: PasskeyCredential[];
}

export const UserSchema = SchemaFactory.createForClass(User);
