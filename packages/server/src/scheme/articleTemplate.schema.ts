import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ArticleTemplateDocument = ArticleTemplate & Document;

@Schema()
export class ArticleTemplate extends Document {
  @Prop({ index: true, unique: true })
  id: number;

  @Prop()
  name: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: '' })
  titleTemplate: string;

  @Prop({ default: '' })
  content: string;

  @Prop({ default: '' })
  category: string;

  @Prop({ default: [] })
  tags: string[];

  @Prop({ default: () => new Date() })
  createdAt: Date;

  @Prop({ default: () => new Date() })
  updatedAt: Date;
}

export const ArticleTemplateSchema = SchemaFactory.createForClass(ArticleTemplate);
