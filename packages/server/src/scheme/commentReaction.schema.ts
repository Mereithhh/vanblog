import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CommentReactionDocument = CommentReaction & Document;

@Schema()
export class CommentReaction extends Document {
  @Prop({ index: true })
  url: string;

  @Prop({ index: true })
  reactionIndex: number;

  @Prop({ default: 0 })
  count: number;

  @Prop({ default: [] })
  voters: string[];

  @Prop({ default: () => new Date() })
  updatedAt: Date;
}

export const CommentReactionSchema = SchemaFactory.createForClass(CommentReaction);
