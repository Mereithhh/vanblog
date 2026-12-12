import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ArticleRevisionDocument = ArticleRevision & Document;

@Schema()
export class ArticleRevision extends Document {
  @Prop({ index: true, unique: true })
  id: number;

  @Prop({ index: true, default: 'article' })
  targetType: 'article' | 'draft';

  @Prop({ index: true })
  targetId: number;

  @Prop({ default: '' })
  title: string;

  @Prop({ default: '' })
  content: string;

  @Prop({ default: '' })
  category: string;

  @Prop({ default: [] })
  tags: string[];

  @Prop({ default: '' })
  summary: string;

  @Prop({ default: '' })
  author: string;

  @Prop({ index: true, default: () => new Date() })
  createdAt: Date;
}

export const ArticleRevisionSchema = SchemaFactory.createForClass(ArticleRevision);
