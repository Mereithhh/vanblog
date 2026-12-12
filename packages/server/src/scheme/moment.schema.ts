import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type MomentDocument = Moment & Document;

@Schema()
export class Moment extends Document {
  @Prop({ index: true, unique: true })
  id: number;

  @Prop({ default: '' })
  content: string;

  @Prop({ default: [] })
  images: string[];

  @Prop({ default: [] })
  tags: string[];

  @Prop({ default: '' })
  author: string;

  @Prop({ default: false })
  hidden: boolean;

  @Prop({ default: 0 })
  like: number;

  @Prop({ index: true, default: () => new Date() })
  createdAt: Date;

  @Prop({ index: true, default: () => new Date() })
  updatedAt: Date;
}

export const MomentSchema = SchemaFactory.createForClass(Moment);
