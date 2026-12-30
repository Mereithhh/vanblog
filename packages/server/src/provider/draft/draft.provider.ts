import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { escapeRegExp } from 'lodash';
import { Model } from 'mongoose';
import { CreateArticleDto } from 'src/types/article.dto';
import {
  CreateDraftDto,
  PublishDraftDto,
  SearchDraftOption,
  UpdateDraftDto,
} from 'src/types/draft.dto';
import { Draft, DraftDocument } from 'src/scheme/draft.schema';
import { ArticleProvider } from '../article/article.provider';
import { parseNumericId } from 'src/utils/numericId';
import { sanitizePagination } from 'src/utils/pagination';
import { sleep } from 'src/utils/sleep';
import {
  prepareRewriteBases,
  rewriteBaseUrlInDocuments,
  RewriteBaseUrlCount,
} from 'src/utils/rewriteBaseUrl';
import { assertArticleHasPassword } from 'src/utils/articleAccess';
export type DraftView = 'admin' | 'public' | 'list';
@Injectable()
export class DraftProvider {
  idLock = false;
  constructor(
    @InjectModel('Draft') private draftModel: Model<DraftDocument>,
    private readonly articleProvider: ArticleProvider,
  ) {}
  publicView = {
    title: 1,
    content: 1,
    tags: 1,
    category: 1,
    updatedAt: 1,
    createdAt: 1,
    author: 1,
    id: 1,
    _id: 0,
  };

  adminView = {
    private: 1,
    hidden: 1,
    cover: 1,
    pathname: 1,
    editors: 1,
    series: 1,
    chapter: 1,
    authorUrl: 1,
    disableComments: 1,
    title: 1,
    content: 1,
    tags: 1,
    category: 1,
    updatedAt: 1,
    createdAt: 1,
    author: 1,
    id: 1,
    _id: 0,
  };

  listView = {
    pathname: 1,
    title: 1,
    tags: 1,
    category: 1,
    updatedAt: 1,
    createdAt: 1,
    author: 1,
    id: 1,
    _id: 0,
  };

  getView(view: DraftView) {
    let thisView: any = this.adminView;
    switch (view) {
      case 'admin':
        thisView = this.adminView;
        break;
      case 'list':
        thisView = this.listView;
        break;
      case 'public':
        thisView = this.publicView;
    }
    return thisView;
  }
  async create(createDraftDto: CreateDraftDto): Promise<Draft> {
    const createdData = new this.draftModel(createDraftDto);
    const newId = await this.getNewId();
    createdData.id = newId;
    return createdData.save();
  }
  // Use insert-only create, not save (the SQLite adapter upserts on save).
  // A retry after a crash between insertion and checkpointing must never
  // overwrite edits, even when two server instances run the same job.
  async createSyncedDraft(data: CreateDraftDto, key: string) {
    if (await this.draftModel.findOne({ _id: key }, { _id: 1 }).exec()) return false;
    try {
      await this.draftModel.create({ ...data, _id: key, id: await this.getNewId() });
      return true;
    } catch (error) {
      if (await this.draftModel.findOne({ _id: key }, { _id: 1 }).exec()) return false;
      throw error;
    }
  }
  async importDrafts(drafts: Draft[]) {
    // 题目相同就合并，以导入的优先
    // for (let i = 0; i < drafts.length; i++) {
    //   const newId = await this.getNewId();
    //   drafts[i].id = newId;
    // }
    for (const draft of drafts) {
      const { id, ...createDto } = draft;
      const title = draft.title;
      const oldDraft = await this.findOneByTitle(title);
      if (oldDraft) {
        await this.updateById(oldDraft.id, { ...createDto, deleted: false });
      } else {
        await this.create(createDto);
      }
    }
  }

  async rewriteBaseUrl(oldBase?: string, newBase?: string): Promise<RewriteBaseUrlCount> {
    const bases = prepareRewriteBases(oldBase, newBase);
    if (!bases) {
      return { updated: 0, replacements: 0 };
    }
    const drafts = await this.draftModel.find({
      $or: [
        {
          deleted: false,
        },
        {
          deleted: { $exists: false },
        },
      ],
    });
    return rewriteBaseUrlInDocuments(
      drafts || [],
      async (id, content) => {
        await this.draftModel.updateOne({ id }, { content, updatedAt: new Date() });
      },
      bases.oldBase,
      bases.newBase,
    );
  }

  async getByOption(
    option: SearchDraftOption,
    editor?: string,
  ): Promise<{ drafts: Draft[]; total: number }> {
    const query: any = {};
    const $and: any = [
      {
        $or: [
          {
            deleted: false,
          },
          {
            deleted: { $exists: false },
          },
        ],
      },
    ];
    const and = [];
    const sort: any = { createdAt: -1 };
    if (option.sortCreatedAt) {
      if (option.sortCreatedAt == 'asc') {
        sort.createdAt = 1;
      }
    }
    if (option.tags) {
      const tags = option.tags.split(',');
      const or: any = [];
      tags.forEach((t) => {
        or.push({
          tags: { $regex: `${t}`, $options: 'i' },
        });
      });
      and.push({ $or: or });
    }
    if (option.category) {
      and.push({
        category: { $regex: `${option.category}`, $options: 'i' },
      });
    }
    if (option.title) {
      and.push({
        title: { $regex: escapeRegExp(option.title), $options: 'i' },
      });
    }
    if (option.startTime || option.endTime) {
      const obj: any = {};
      if (option.startTime) {
        obj['$gte'] = new Date(option.startTime);
      }
      if (option.endTime) {
        obj['$lte'] = new Date(option.endTime);
      }
      $and.push({ createdAt: obj });
    }

    if (and.length) {
      $and.push({ $and: and });
    }

    if (editor) $and.push({ editors: { $in: [editor] } });
    query.$and = $and;
    const view = option.toListView ? this.listView : this.adminView;

    const paging = sanitizePagination(option.page, option.pageSize);
    const drafts = await this.draftModel
      .find(query, view)
      .sort(sort)
      .skip(paging.skip)
      .limit(paging.pageSize)
      .exec();
    const total = await this.draftModel.countDocuments(query).exec();

    return {
      drafts,
      total,
    };
  }
  async publish(id: number, options: PublishDraftDto) {
    const draft = await this.getById(id);
    if (!draft.content?.trim()) throw new BadRequestException('请先写入正文再发布');
    const createArticleDto: CreateArticleDto = {
      title: draft.title,
      content: draft.content,
      tags: draft.tags,
      category: draft.category,
      author: draft.author,
    };
    for (const key of [
      'cover',
      'pathname',
      'series',
      'chapter',
      'authorUrl',
      'disableComments',
      'private',
      'hidden',
    ]) {
      if (draft[key] !== undefined) createArticleDto[key] = draft[key];
    }
    for (const [k, v] of Object.entries(options || {})) {
      createArticleDto[k] = v;
    }
    // Only imported posts carry their original publication dates.
    if (draft.importedCreatedAt) Object.assign(createArticleDto, { createdAt: draft.importedCreatedAt });
    if (draft.importedUpdatedAt) Object.assign(createArticleDto, { updatedAt: draft.importedUpdatedAt });
    assertArticleHasPassword(createArticleDto, null);
    (createArticleDto as any).editors = draft.editors || [];
    const res = await this.articleProvider.create(createArticleDto);
    await this.deleteById(id);
    return res;
  }

  async getAll(): Promise<Draft[]> {
    return this.draftModel.find({ deleted: false }).exec();
  }

  async getById(id: number | string): Promise<Draft> {
    const numericId = parseNumericId(id);
    return this.draftModel.findOne({ id: numericId, deleted: false }).exec();
  }
  async findById(id: number | string): Promise<Draft> {
    const numericId = parseNumericId(id);
    return this.draftModel.findOne({ id: numericId }).exec();
  }
  async findOneByTitle(title: string): Promise<Draft> {
    return this.draftModel.findOne({ title }).exec();
  }

  async searchByString(str: string): Promise<Draft[]> {
    return this.draftModel
      .find({
        $or: [
          { content: { $regex: `*${str}*`, $options: 'i' } },
          { title: { $regex: `*${str}*`, $options: 'i' } },
        ],
      })
      .exec();
  }

  async findAll(): Promise<Draft[]> {
    return this.draftModel.find().exec();
  }
  async deleteById(id: number | string) {
    const numericId = parseNumericId(id);
    return this.draftModel.updateOne({ id: numericId }, { deleted: true }).exec();
  }

  async updateCategoryName(oldName: string, newName: string) {
    if (!oldName || !newName || oldName === newName) {
      return { modifiedCount: 0 };
    }
    return this.draftModel.updateMany({ category: oldName }, { category: newName });
  }

  async updateById(id: number | string, updateDraftDto: UpdateDraftDto) {
    const numericId = parseNumericId(id);
    return this.draftModel.updateOne(
      { id: numericId },
      { ...updateDraftDto, updatedAt: new Date() },
    );
  }

  async getNewId() {
    while (this.idLock) {
      await sleep(10);
    }
    this.idLock = true;
    const maxObj = await this.draftModel.find({}).sort({ id: -1 }).limit(1);
    let res = 1;
    if (maxObj.length) {
      res = maxObj[0].id + 1;
    }
    this.idLock = false;
    return res;
  }
}
