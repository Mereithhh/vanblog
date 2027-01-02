import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { MomentDocument } from 'src/scheme/moment.schema';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { randomBytes } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import dayjs from 'dayjs';
import { config } from 'src/config';
import { PluginProvider } from 'src/provider/plugin/plugin.provider';
import { ArticleProvider } from 'src/provider/article/article.provider';
import { CategoryProvider } from 'src/provider/category/category.provider';
import { TagProvider } from 'src/provider/tag/tag.provider';
import { MetaProvider } from 'src/provider/meta/meta.provider';
import { DraftProvider } from 'src/provider/draft/draft.provider';
import { SettingProvider } from 'src/provider/setting/setting.provider';
import { StaticProvider } from 'src/provider/static/static.provider';
import { CommentProvider } from 'src/provider/comment/comment.provider';
import { toExportCategory } from 'src/utils/backupCategories';

@Injectable()
export class BackupTask {
  private readonly logger = new Logger(BackupTask.name);

  constructor(
    private readonly pluginProvider: PluginProvider,
    private readonly articleProvider: ArticleProvider,
    private readonly categoryProvider: CategoryProvider,
    private readonly tagProvider: TagProvider,
    private readonly metaProvider: MetaProvider,
    private readonly draftProvider: DraftProvider,
    private readonly settingProvider: SettingProvider,
    private readonly staticProvider: StaticProvider,
    private readonly commentProvider: CommentProvider,
    @Optional() @InjectModel('Moment') private moments?: Model<MomentDocument>,
  ) {}

  @Cron('0 0 * * * *')
  async runScheduledBackup() {
    try {
      const plugin = await this.pluginProvider.getPlugin('vanblog-auto-backup');
      if (!plugin || !plugin.enabled) {
        return;
      }
      const targetHour = Number(plugin.config?.hour ?? 3);
      if (dayjs().hour() !== targetHour) {
        return;
      }
      await this.executeBackupNow(Number(plugin.config?.maxKeep ?? 7));
    } catch (err: any) {
      this.logger.warn(`自动备份执行跳过: ${err?.message || err}`);
    }
  }

  async executeBackupNow(maxKeep = 7) {
    const backupDir = path.join(config.staticPath, 'backups');
    fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });
    const [articles, categoryDocs, tags, meta, drafts, staticSetting, staticItems, comments] =
      await Promise.all([
        this.articleProvider.getAll('admin', true),
        this.categoryProvider.getAllCategories(true),
        this.tagProvider.getAllTags(true),
        this.metaProvider.getAll(),
        this.draftProvider.getAll(),
        this.settingProvider.getStaticSetting(),
        this.staticProvider.exportAll(),
        this.commentProvider.exportAllComments(),
      ]);
    const payload = {
      exportedAt: new Date().toISOString(),
      articles,
      categories: (categoryDocs || []).map((c) => toExportCategory(c)),
      tags,
      meta,
      drafts,
      moments: this.moments ? await this.moments.find({}, { _id: 0 }).exec() : [],
      static: staticItems,
      comments,
      setting: { static: staticSetting },
    };
    const suffix = randomBytes(6).toString('hex');
    const fileName = `auto-backup-${dayjs().format('YYYY-MM-DD-HHmmss')}-${suffix}.json`;
    const fullPath = path.join(backupDir, fileName);
    fs.writeFileSync(fullPath, JSON.stringify(payload, null, 2), { encoding: 'utf8', mode: 0o600 });
    this.logger.log(`自动备份已保存: ${fullPath}`);
    this.pluginProvider.backupCompleted('scheduled', articles.length, comments.length);

    // Prune older backup files beyond maxKeep
    const files = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('auto-backup-') && f.endsWith('.json'))
      .sort()
      .reverse();
    for (const stale of files.slice(Math.max(1, maxKeep))) {
      fs.rmSync(path.join(backupDir, stale), { force: true });
    }
    return fullPath;
  }
}