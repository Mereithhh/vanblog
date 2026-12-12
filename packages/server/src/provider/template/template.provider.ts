import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ArticleTemplateDocument } from 'src/scheme/articleTemplate.schema';

@Injectable()
export class TemplateProvider {
  constructor(
    @InjectModel('ArticleTemplate')
    private readonly templateModel: Model<ArticleTemplateDocument>,
  ) {}

  private async getNextId(): Promise<number> {
    const [last] = await this.templateModel.find({}).sort({ id: -1 }).limit(1).exec();
    return last ? Number(last.id) + 1 : 1;
  }

  async list() {
    return this.templateModel.find({}).sort({ updatedAt: -1 }).exec();
  }

  async create(dto: {
    name: string;
    description?: string;
    titleTemplate?: string;
    content: string;
    category?: string;
    tags?: string[];
  }) {
    if (!dto.name?.trim()) {
      throw new BadRequestException('模板名称不能为空');
    }
    const id = await this.getNextId();
    return this.templateModel.create({
      id,
      name: dto.name.trim(),
      description: dto.description || '',
      titleTemplate: dto.titleTemplate || '',
      content: dto.content || '',
      category: dto.category || '',
      tags: Array.isArray(dto.tags) ? dto.tags : [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async update(id: number, patch: any) {
    const existing = await this.templateModel.findOne({ id: Number(id) }).exec();
    if (!existing) throw new NotFoundException('模板不存在');
    await this.templateModel.updateOne(
      { id: Number(id) },
      { ...patch, updatedAt: new Date() },
    );
    return this.templateModel.findOne({ id: Number(id) }).exec();
  }

  async remove(id: number) {
    await this.templateModel.deleteOne({ id: Number(id) });
    return { deleted: true };
  }
}
