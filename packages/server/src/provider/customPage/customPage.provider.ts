import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CustomPage, CustomPageDocument } from 'src/scheme/customPage.schema';

export function rootKind(path: string) {
  // A flat text file is a virtual route, never a write into the web root.
  if (typeof path !== 'string' || /[\r\n]/.test(path)) return null;
  if (/^\/(?:ui|comment|favicon|swagger|admin)/i.test(path)) return null;
  if (/^\/(?:robots|llms(?:-full)?)\.txt$/i.test(path)) return null;
  if (/^\/[a-z0-9][a-z0-9_-]{0,95}\.txt$/i.test(path)) return 'text';
  if (
    /^\/(google[a-f0-9]+\.html|(?:Baidu|baidu)_verify_[A-Za-z0-9_-]+\.html|MP_verify_[A-Za-z0-9_-]+\.txt)$/.test(
      path,
    )
  )
    return 'text';
  if (
    !/^\/[a-z][a-z0-9-]{0,62}$/.test(path) ||
    /^\/(admin|api|post|category|tag|timeline|page|about|link|moment|series|static|rss|sitemap|c|custom|swagger|assets|img|favicon|robots|feed|atom)$/.test(
      path,
    )
  )
    return null;
  return 'html';
}
function validateShortPage(dto: CustomPage) {
  if (dto.shortUrl && (dto.shortUrl !== true || dto.type !== 'file' || !rootKind(dto.path)))
    throw new ForbiddenException('Invalid or reserved short URL');
}

@Injectable()
export class CustomPageProvider {
  constructor(
    @InjectModel('CustomPage')
    private customPageModal: Model<CustomPageDocument>,
  ) {}
  async createCustomPage(dto: CustomPage) {
    validateShortPage(dto);
    const old = await this.customPageModal.findOne({ path: dto.path });
    if (old) {
      throw new ForbiddenException('已有此路由的自定义页面！无法重复创建！');
    }
    return await this.customPageModal.create(dto);
  }
  async updateCustomPage(dto: CustomPage) {
    const id = (dto as CustomPage & { _id?: unknown })._id;
    const update: Partial<CustomPage> = { updatedAt: new Date() };
    validateShortPage(dto);
    if (dto.shortUrl !== undefined) update.shortUrl = dto.shortUrl;
    if (dto.name != null) {
      update.name = dto.name;
    }
    if (dto.path != null) {
      update.path = dto.path;
    }
    if (dto.type != null) {
      update.type = dto.type;
    }
    if (dto.html != null) {
      update.html = dto.html;
    }

    if (id && dto.path) {
      const conflict = await this.customPageModal.findOne({ path: dto.path });
      if (conflict && String(conflict._id) !== String(id)) {
        throw new ForbiddenException('已有此路由的自定义页面！无法重复创建！');
      }
    }

    // 修改信息 may change path; look up by _id so the write still hits the row.
    // HTML-only saves from the editor also send _id. Path is a fallback.
    const filter = id ? { _id: id } : { path: dto.path };
    return await this.customPageModal.updateOne(filter, update);
  }
  async getCustomPageByPath(path: string) {
    return await this.customPageModal.findOne({ path });
  }
  async getAll() {
    return await this.customPageModal.find({}, { html: 0 });
  }
  async deleteByPath(path: string) {
    return await this.customPageModal.deleteOne({ path });
  }
}
