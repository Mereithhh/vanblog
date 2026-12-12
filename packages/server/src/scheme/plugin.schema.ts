import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes } from 'mongoose';

export type PluginDocument = Plugin & Document;

@Schema()
export class Plugin extends Document {
  @Prop({ index: true, unique: true })
  pluginId: string;

  @Prop()
  name: string;

  @Prop({ default: '1.0.0' })
  version: string;

  @Prop({ default: '' })
  author: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: false })
  enabled: boolean;

  @Prop({ default: false })
  builtin: boolean;

  @Prop({ type: SchemaTypes.Mixed, default: {} })
  manifest: Record<string, any>;

  @Prop({ type: SchemaTypes.Mixed, default: {} })
  config: Record<string, any>;

  @Prop({ default: '' })
  script: string;

  @Prop({ default: () => new Date() })
  createdAt: Date;

  @Prop({ default: () => new Date() })
  updatedAt: Date;
}

export const PluginSchema = SchemaFactory.createForClass(Plugin);
