import { Injectable, NotAcceptableException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ArticleProvider } from '../article/article.provider';
import { DraftProvider } from '../draft/draft.provider';
import { CategoryDocument } from 'src/scheme/category.schema';
import { sleep } from 'src/utils/sleep';
import { UpdateCategoryDto } from 'src/types/category.dto';
import { BackupCategory } from 'src/utils/backupCategories';
import { applyCategoryNameOrder, nextCategoryOrder, sortCategoriesByOrder } from 'src/utils/categoryOrder';
import { assertArticleHasPassword } from 'src/utils/articleAccess';

@Injectable()
export class CategoryProvider {
  idLock = false;
  constructor(
    @InjectModel('Category') private categoryModal: Model<CategoryDocument>,
    private readonly articleProvider: ArticleProvider,
    private readonly draftProvider: DraftProvider,
  ) {}
  async getCategoriesWithArticle(includeHidden: boolean) {
    const allArticles = await this.articleProvider.getAll('list', includeHidden);
    const categories = await this.getAllCategories(false, includeHidden);
    const data = {};
    categories.forEach((c) => {
      data[c] = [];
    });
    allArticles.forEach((a) => {
      data[a.category]?.push(a);
    });
    return data;
  }
  async getPieData() {
    const oldData = await this.getCategoriesWithArticle(true);
    const categories = Object.keys(oldData);
    if (!categories || categories.length < 0) {
      return [];
    }
    const res = [];
    categories.forEach((c) => {
      res.push({
        type: c,
        value: oldData[c].length || 0,
      });
    });
    return res;
  }

  isHiddenCategory(doc: { hidden?: boolean } | null | undefined) {
    return Boolean(doc?.hidden);
  }

  async getPublicCategoryNames() {
    return this.getAllCategories(false, false);
  }

  async getAllCategories(all?: boolean, includeHidden = true) {
    const d = await this.categoryModal.find({});
    if (!d || !d.length) {
      return [];
    }
    const list = includeHidden ? d : d.filter((item) => !this.isHiddenCategory(item));
    const sorted = sortCategoriesByOrder(list);
    if (all) return sorted;
    else return sorted.map((item) => item.name);
  }

  async getArticlesByCategory(name: string, includeHidden: boolean) {
    const d = await this.getCategoriesWithArticle(includeHidden);
    return d[name] ?? [];
  }

  async importCategories(categories: BackupCategory[]) {
    if (!categories || !categories.length) {
      return;
    }
    for (const item of categories) {
      if (!item?.name) {
        continue;
      }
      const existData = await this.categoryModal.findOne({
        name: item.name,
      });
      if (existData) {
        const patch: Partial<BackupCategory> = {};
        if (item.parentName !== undefined) patch.parentName = item.parentName;
        if (item.private !== undefined) {
          patch.private = item.private;
        }
        if (item.password !== undefined) {
          patch.password = item.password;
        }
        if (item.hidden !== undefined) {
          patch.hidden = item.hidden;
        }
        if (item.order !== undefined) {
          patch.order = item.order;
        }
        if (item.type !== undefined) {
          patch.type = item.type;
        }
        if (Object.keys(patch).length) {
          await this.categoryModal.updateOne({ name: item.name }, patch);
        }
        continue;
      }
      let id = item.id;
      if (id != null) {
        const existById = await this.categoryModal.findOne({ id });
        if (existById) {
          id = await this.getNewId();
        }
      } else {
        id = await this.getNewId();
      }
      const existing = await this.categoryModal.find({});
      await this.categoryModal.create({
        id,
        name: item.name,
        ...(item.parentName ? { parentName: item.parentName } : {}),
        type: item.type || 'category',
        private: item.private || false,
        password: item.password || '',
        hidden: item.hidden || false,
        order: typeof item.order === 'number' ? item.order : nextCategoryOrder(existing),
      });
    }
  }

  async addOne(name: string) {
    const existData = await this.categoryModal.findOne({
      name,
    });
    if (existData) {
      throw new NotAcceptableException('分类名重复，无法创建！');
    } else {
      const existing = await this.categoryModal.find({});
      await this.categoryModal.create({
        id: await this.getNewId(),
        name,
        type: 'category',
        private: false,
        hidden: false,
        order: nextCategoryOrder(existing),
      });
    }
  }

  async getNewId() {
    while (this.idLock) {
      await sleep(10);
    }
    this.idLock = true;
    const maxObj = await this.categoryModal.find({}).sort({ id: -1 }).limit(1);
    let res = 1;
    if (maxObj.length) {
      res = maxObj[0].id + 1;
    }
    this.idLock = false;
    return res;
  }

  async deleteOne(name: string) {
    // 先检查一下有没有这个分类的文章
    const d = await this.getArticlesByCategory(name, true);
    if (d && d.length) {
      throw new NotAcceptableException('分类已有文章，无法删除！');
    }
    if ((await this.categoryModal.find({ parentName: name })).length)
      throw new NotAcceptableException('请先移出子分类');
    await this.categoryModal.deleteOne({
      name,
    });
  }

  async reorderCategories(names: string[]) {
    if (!Array.isArray(names) || !names.length) {
      throw new NotAcceptableException('无有效排序信息！');
    }
    const docs = await this.categoryModal.find({});
    if (!docs || !docs.length) {
      throw new NotAcceptableException('无分类可排序！');
    }
    const updates = applyCategoryNameOrder(docs, names);
    if (!updates.length) {
      throw new NotAcceptableException('无有效排序信息！');
    }
    for (const item of updates) {
      await this.categoryModal.updateOne({ name: item.name }, { order: item.order });
    }
    return updates;
  }

  async updateCategoryByName(name: string, dto: UpdateCategoryDto) {
    if (Object.keys(dto).length == 0) {
      throw new NotAcceptableException('无有效信息，无法修改！');
    }
    const existing = await this.categoryModal.findOne({ name });
    assertArticleHasPassword(dto, existing);
    if (dto.parentName !== undefined) {
      const all = await this.categoryModal.find({});
      const parents = new Map(all.map((c) => [c.name, c.parentName]));
      const seen = new Set([name]);
      for (let p = dto.parentName; p; p = parents.get(p)) {
        if (!parents.has(p) || seen.has(p))
          throw new NotAcceptableException('上级分类不存在或形成循环');
        seen.add(p);
      }
    }
    if (dto.order !== undefined && (typeof dto.order !== 'number' || !Number.isFinite(dto.order))) {
      throw new NotAcceptableException('排序值无效！');
    }
    if (dto.name && name != dto.name) {
      const existData = await this.categoryModal.findOne({
        name: dto.name,
      });
      if (existData) {
        throw new NotAcceptableException('分类名重复，无法修改！');
      }
      // Articles and drafts store the category as a name string, so rename
      // must rewrite every reference. updateMany avoids depending on list
      // views / numeric ids, and also covers hidden or soft-deleted docs.
      await this.articleProvider.updateCategoryName(name, dto.name);
      await this.draftProvider.updateCategoryName(name, dto.name);
      for (const child of await this.categoryModal.find({ parentName: name })) {
        await this.categoryModal.updateOne({ name: child.name }, { parentName: dto.name });
      }
    }
    await this.categoryModal.updateOne(
      {
        name: name,
      },
      {
        ...dto,
      },
    );
  }
}
