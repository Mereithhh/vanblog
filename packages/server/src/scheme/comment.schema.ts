import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CommentStatus = 'approved' | 'waiting' | 'spam';
export type CommentDocument = Comment & Document;

@Schema()
export class Comment extends Document {
  @Prop({ index: true, unique: true })
  id: number;

  @Prop({ index: true })
  url: string;

  @Prop({ default: '' })
  nick: string;

  @Prop({ default: '' })
  mail: string;

  @Prop({ default: '' })
  link: string;

  @Prop({ default: '' })
  ip: string;

  @Prop({ default: '' })
  ua: string;

  @Prop({ default: '' })
  os: string;

  @Prop({ default: '' })
  browser: string;

  @Prop({ default: '' })
  comment: string;

  @Prop({ default: '' })
  rawComment: string;

  @Prop({ default: 'approved', index: true })
  status: CommentStatus;

  @Prop({ index: true })
  pid?: number;

  @Prop({ index: true })
  rid?: number;

  @Prop({ default: false })
  sticky: boolean;

  @Prop({ default: 0 })
  like: number;

  @Prop({ default: [] })
  likedBy: string[];

  @Prop()
  userId?: number;

  @Prop({ default: false })
  isAdmin: boolean;

  // Only set for a new reply held for moderation. SQLite stores this optional flag in extra.
  @Prop()
  replyMailPending?: boolean;

  @Prop({ default: '' })
  avatar: string;

  @Prop()
  legacyId?: string;

  @Prop({ index: true, default: () => new Date() })
  createdAt: Date;

  @Prop({ index: true, default: () => new Date() })
  updatedAt: Date;
}

export const CommentSchema = SchemaFactory.createForClass(Comment);
