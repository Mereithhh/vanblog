import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CommentUserDocument = CommentUser & Document;

@Schema()
export class CommentUser extends Document {
  @Prop({ index: true, unique: true })
  id: number;

  @Prop()
  displayName: string;

  @Prop({ index: true, unique: true })
  email: string;

  @Prop({ default: '' })
  url: string;

  @Prop()
  passwordHash: string;

  @Prop()
  salt: string;

  @Prop({ default: '' })
  avatar: string;

  @Prop({ default: 'guest' })
  type: 'administrator' | 'guest';

  @Prop({ default: '' })
  label: string;

  @Prop({ default: () => new Date() })
  createdAt: Date;

  @Prop({ default: () => new Date() })
  updatedAt: Date;
}

export const CommentUserSchema = SchemaFactory.createForClass(CommentUser);
