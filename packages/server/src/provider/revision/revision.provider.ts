import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ArticleRevisionDocument } from 'src/scheme/articleRevision.schema';
import { ArticleDocument } from 'src/scheme/article.schema';
import { DraftDocument } from 'src/scheme/draft.schema';

const MAX_REVISIONS_PER_TARGET = 30;

@Injectable()
export class RevisionProvider {
  constructor(
    @InjectModel('ArticleRevision')
    private readonly revisionModel: Model<ArticleRevisionDocument>,
    @InjectModel('Article')
    private readonly articleModel: Model<ArticleDocument>,
    @InjectModel('Draft')
    private readonly draftModel: Model<DraftDocument>,
  ) {}

  private async getNextId(): Promise<number> {
    const [last] = await this.revisionModel.find({}).sort({ id: -1 }).limit(1).exec();
    return last ? Number(last.id) + 1 : 1;
  }

  async createSnapshot(params: {
    targetType: 'article' | 'draft';
    targetId: number;
    title: string;
    content: string;
    category?: string;
    tags?: string[];
    summary?: string;
    author?: string;
  }) {
    const targetId = Number(params.targetId);
    // Avoid duplicate consecutive identical snapshots
    const [latest] = await this.revisionModel
      .find({ targetType: params.targetType, targetId })
      .sort({ createdAt: -1 })
      .limit(1)
      .exec();
    if (
      latest &&
      latest.title === (params.title || '') &&
      latest.content === (params.content || '')
    ) {
      return latest;
    }

    const id = await this.getNextId();
    const created = await this.revisionModel.create({
      id,
      targetType: params.targetType,
      targetId,
      title: params.title || '',
      content: params.content || '',
      category: params.category || '',
      tags: Array.isArray(params.tags) ? params.tags : [],
      summary: params.summary || '自动保存版本',
      author: params.author || '',
      createdAt: new Date(),
    });

    // Prune older snapshots beyond cap
    const all = await this.revisionModel
      .find({ targetType: params.targetType, targetId })
      .sort({ createdAt: -1 })
      .exec();
    if (all.length > MAX_REVISIONS_PER_TARGET) {
      const staleIds = all.slice(MAX_REVISIONS_PER_TARGET).map((r) => r.id);
      await this.revisionModel.deleteMany({ id: { $in: staleIds } });
    }
    return created;
  }

  async listRevisions(targetType: 'article' | 'draft', targetId: number) {
    return this.revisionModel
      .find({ targetType, targetId: Number(targetId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  async getRevisionById(id: number) {
    return this.revisionModel.findOne({ id: Number(id) }).exec();
  }

  async restoreRevision(revisionId: number) {
    const rev = await this.revisionModel.findOne({ id: Number(revisionId) }).exec();
    if (!rev) {
      throw new NotFoundException('历史版本不存在');
    }
    if (rev.targetType === 'article') {
      const current = await this.articleModel.findOne({ id: rev.targetId }).exec();
      if (!current) throw new NotFoundException('文章不存在');
      await this.createSnapshot({
        targetType: 'article',
        targetId: rev.targetId,
        title: current.title,
        content: current.content,
        category: current.category,
        tags: current.tags,
        summary: `恢复版本 #${rev.id} 前的备份`,
        author: current.author,
      });
      await this.articleModel.updateOne(
        { id: rev.targetId },
        {
          title: rev.title,
          content: rev.content,
          category: rev.category || current.category,
          tags: rev.tags || current.tags,
          updatedAt: new Date(),
        },
      );
      return this.articleModel.findOne({ id: rev.targetId }).exec();
    } else {
      const current = await this.draftModel.findOne({ id: rev.targetId }).exec();
      if (!current) throw new NotFoundException('草稿不存在');
      await this.createSnapshot({
        targetType: 'draft',
        targetId: rev.targetId,
        title: current.title,
        content: current.content,
        category: current.category,
        tags: current.tags,
        summary: `恢复版本 #${rev.id} 前的备份`,
        author: current.author,
      });
      await this.draftModel.updateOne(
        { id: rev.targetId },
        {
          title: rev.title,
          content: rev.content,
          category: rev.category || current.category,
          tags: rev.tags || current.tags,
          updatedAt: new Date(),
        },
      );
      return this.draftModel.findOne({ id: rev.targetId }).exec();
    }
  }

  async deleteRevision(id: number) {
    await this.revisionModel.deleteOne({ id: Number(id) });
    return { deleted: true };
  }
}
