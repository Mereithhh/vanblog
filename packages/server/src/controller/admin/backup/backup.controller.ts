import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { MomentDocument } from 'src/scheme/moment.schema';
import { rejectDemoWrite } from 'src/utils/demo';
import {
  Body,
  Controller,
  Get,
  Logger,
  Optional,
  Post,
  Put,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ArticleProvider } from 'src/provider/article/article.provider';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { CategoryProvider } from 'src/provider/category/category.provider';
import { DraftProvider } from 'src/provider/draft/draft.provider';
import { MetaProvider } from 'src/provider/meta/meta.provider';
import { TagProvider } from 'src/provider/tag/tag.provider';
import { UserProvider } from 'src/provider/user/user.provider';
import { PluginProvider } from 'src/provider/plugin/plugin.provider';
import { FileInterceptor } from '@nestjs/platform-express';
import { removeID } from 'src/utils/removeId';
import { ViewerProvider } from 'src/provider/viewer/viewer.provider';
import { VisitProvider } from 'src/provider/visit/visit.provider';
import { StaticProvider } from 'src/provider/static/static.provider';
import { SettingProvider } from 'src/provider/setting/setting.provider';
import { ApiToken } from 'src/provider/swagger/token';
import { ISRProvider } from 'src/provider/isr/isr.provider';
import { CommentProvider } from 'src/provider/comment/comment.provider';
import { collectCategoriesFromBackup, toExportCategory } from 'src/utils/backupCategories';

@ApiTags('backup')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/backup')
export class BackupController {
  private readonly logger = new Logger(BackupController.name);

  constructor(
    private readonly articleProvider: ArticleProvider,
    private readonly categoryProvider: CategoryProvider,
    private readonly tagProvider: TagProvider,
    private readonly metaProvider: MetaProvider,
    private readonly draftProvider: DraftProvider,
    private readonly userProvider: UserProvider,
    private readonly viewerProvider: ViewerProvider,
    private readonly visitProvider: VisitProvider,
    private readonly settingProvider: SettingProvider,
    private readonly staticProvider: StaticProvider,
    private readonly isrProvider: ISRProvider,
    @Optional() private readonly commentProvider?: CommentProvider,
    @Optional() private readonly pluginProvider?: PluginProvider,
    @Optional() @InjectModel('Moment') private moments?: Model<MomentDocument>,
  ) {}

  @Get('export')
  async getAll(@Res() res: Response) {
    const articles = await this.articleProvider.getAll('admin', true);
    const categoryDocs = await this.categoryProvider.getAllCategories(true);
    const categories = (categoryDocs || []).map((item) => toExportCategory(item));
    const tags = await this.tagProvider.getAllTags(true);
    const meta = await this.metaProvider.getAll();
    const drafts = await this.draftProvider.getAll();
    const rawUser = await this.userProvider.getUser();
    const userObj = rawUser?.toObject ? rawUser.toObject() : rawUser ? { ...rawUser } : rawUser;
    if (userObj && typeof userObj === 'object') {
      delete userObj.twoFactorEnabled;
      delete userObj.twoFactorSecret;
      delete userObj.twoFactorRecoveryCodes;
      delete userObj.twoFactorLastStep;
      delete userObj.passkeys;
    }
    const user = userObj;
    // 访客记录
    const viewer = await this.viewerProvider.getAll();
    const visit = await this.visitProvider.getAll();
    // 设置表
    const staticSetting = await this.settingProvider.getStaticSetting();
    const staticItems = await this.staticProvider.exportAll();
    const comments = this.commentProvider ? await this.commentProvider.exportAllComments() : [];
    const data = {
      articles,
      tags,
      meta,
      drafts,
      categories,
      user,
      viewer,
      visit,
      static: staticItems,
      comments,
      moments: this.moments ? await this.moments.find({}, { _id: 0 }).exec() : [],
      setting: { static: staticSetting },
    };
    res.once('finish', () => {
      if (res.statusCode === 200) {
        this.pluginProvider?.backupCompleted('manual', articles.length, comments.length);
      }
    });
    res.attachment('temp.json').send(JSON.stringify(data, null, 2));
  }

  @Post('/import')
  @UseInterceptors(FileInterceptor('file'))
  async importAll(@UploadedFile() file: Express.Multer.File) {
    rejectDemoWrite();
    const json = file.buffer.toString();
    const data = JSON.parse(json);
    const { meta, setting, categories } = data;
    let { articles, drafts, viewer, visit, static: staticItems } = data;
    // 去掉 id
    articles = removeID(articles);
    drafts = removeID(drafts);
    viewer = removeID(viewer);
    visit = removeID(visit);
    if (staticItems) {
      staticItems = removeID(staticItems);
    }
    if (setting && setting.static) {
      setting.static = { ...setting.static, _id: undefined, __v: undefined };
    }
    if (meta) {
      delete meta._id;
    }

    const toImportCategories = collectCategoriesFromBackup({
      categories,
      articles,
      drafts,
      meta,
    });
    await this.categoryProvider.importCategories(toImportCategories);
    if (toImportCategories.length && meta) {
      meta.categories = toImportCategories.map((item) => item.name);
    }

    await this.articleProvider.importArticles(articles);
    await this.draftProvider.importDrafts(drafts);
    // 新机器必须先初始化后台账号才能打开导入页。覆盖 user 会把刚配好的登录顶掉，
    // 甚至把备份里已哈希的密码再哈希一次，两边账号都登不进去。账号改走设置页。
    if (data.user) {
      this.logger.log('导入备份时保留当前后台账号，未覆盖用户数据');
    }
    await this.metaProvider.update(meta);
    await this.settingProvider.importSetting(setting);
    await this.staticProvider.importItems(staticItems);
    if (visit) {
      await this.visitProvider.import(visit);
    }
    if (viewer) {
      await this.viewerProvider.import(viewer);
    }
    if (this.moments && Array.isArray(data.moments)) {
      for (const m of data.moments) {
        if (
          Number.isSafeInteger(m.id) &&
          m.id > 0 &&
          typeof m.content === 'string' &&
          !(await this.moments.findOne({ id: m.id }))
        ) {
          await this.moments.create({
            id: m.id,
            content: m.content,
            author: m.author,
            hidden: !!m.hidden,
            createdAt: m.createdAt,
          });
        }
      }
    }
    if (Array.isArray(data.comments) && this.commentProvider) {
      await this.commentProvider.importComments(data.comments);
    }
    this.isrProvider.activeAll('导入备份触发增量渲染！');
    return {
      statusCode: 200,
      data: '导入成功！',
    };
  }
}