import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes } from 'mongoose';

export type ThemeDocument = Theme & Document;

@Schema()
export class Theme extends Document {
  @Prop({ index: true, unique: true })
  themeId: string;

  @Prop()
  name: string;

  @Prop({ default: '1.0.0' })
  version: string;

  @Prop({ default: '' })
  author: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: false })
  active: boolean;

  @Prop({ default: false })
  builtin: boolean;

  @Prop({ type: SchemaTypes.Mixed, default: {} })
  manifest: Record<string, any>;

  @Prop({ type: SchemaTypes.Mixed, default: {} })
  config: Record<string, any>;

  @Prop({ default: '' })
  customCss: string;

  @Prop({ default: '' })
  customHead: string;

  @Prop({ default: '' })
  customScript: string;

  @Prop({ default: () => new Date() })
  createdAt: Date;

  @Prop({ default: () => new Date() })
  updatedAt: Date;
}

export const ThemeSchema = SchemaFactory.createForClass(Theme);
