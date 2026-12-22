import { forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Meta, MetaDocument } from 'src/scheme/meta.schema';
import { UpdateSiteInfoDto } from 'src/types/site.dto';
import { RewardItem } from 'src/types/reward.dto';
import { SocialItem, SocialType } from 'src/types/social.dto';
import {
  CUSTOM_SOCIAL_TYPE,
  generateSocialId,
  isBuiltinSocialType,
  isCustomSocialType,
  sameSocialItem,
  shouldDeleteSocial,
} from 'src/utils/social';
import { LinkItem } from 'src/types/link.dto';
import { UserProvider } from '../user/user.provider';
import { VisitProvider } from '../visit/visit.provider';
import { ArticleProvider } from '../article/article.provider';
import dayjs from 'dayjs';
import { isTrue } from 'src/utils/isTrue';
import { sanitizeArticlesPerPage } from 'src/utils/articlesPerPage';
import { sanitizePageCopy } from 'src/utils/pageCopy';
import { ViewerProvider } from '../viewer/viewer.provider';
@Injectable()
export class MetaProvider {
  logger = new Logger(MetaProvider.name);
  private wordTimer?: ReturnType<typeof setTimeout>;
  private pendingWords?: string;
  private countingWords?: Promise<void>;
  constructor(
    @InjectModel('Meta')
    private metaModel: Model<MetaDocument>,
    private readonly userProvider: UserProvider,
    private readonly visitProvider: VisitProvider,
    private readonly viewProvider: ViewerProvider,
    @Inject(forwardRef(() => ArticleProvider))
    private readonly articleProvider: ArticleProvider,
  ) {}

  async updateTotalWords(reason: string) {
    this.pendingWords = reason;
    if (this.wordTimer) clearTimeout(this.wordTimer);
    // CMS-only instances may not have a reader requesting the new total.
    this.wordTimer = setTimeout(() => {
      this.refreshWords().catch((err) => this.logger.warn(`字数统计失败：${err.message}`));
    }, 30_000);
  }

  private async refreshWords() {
    // All concurrent page builds share the scan. If a write lands during
    // counting, finish one more pass before returning a total to the reader.
    while (this.pendingWords || this.countingWords) {
      if (!this.countingWords) {
        const reason = this.pendingWords;
        this.pendingWords = undefined;
        clearTimeout(this.wordTimer);
        this.wordTimer = undefined;
        this.countingWords = this.articleProvider.countTotalWords().then(async total => {
          await this.update({ totalWordCount: total });
          this.logger.log(`${reason}触发更新字数缓存：当前文章总字数: ${total}`);
        }).catch(err => {
          this.pendingWords ||= reason;
          throw err;
        }).finally(() => { this.countingWords = undefined; });
      }
      await this.countingWords;
    }
  }

  async getViewer() {
    const old = await this.getAll();
    const ov = old.viewer || 0;
    const oldVisited = old.visited || 0;
    const newViewer = ov;
    const newVisited = oldVisited;
    return { visited: newVisited, viewer: newViewer };
  }
  async addViewer(isNew: boolean, pathname: string, isNewByPath: boolean) {
    const old = await this.getAll();
    const ov = old.viewer || 0;
    const oldVisited = old.visited || 0;
    const newViewer = ov + 1;
    let newVisited = oldVisited;
    let isNewVisitorByArticle = false;
    if (isTrue(isNew)) {
      newVisited += 1;
    }
    if (isTrue(isNewByPath)) {
      isNewVisitorByArticle = true;
    }
    // 这个是 meta 的
    await this.update({
      viewer: newViewer,
      visited: newVisited,
    });
    // 更新文章的
    const r = /\/post\//;
    const isArticlePath = r.test(pathname);
    if (isArticlePath) {
      await this.articleProvider.updateViewerByPathname(
        pathname.replace('/post/', ''),
        isNewByPath,
      );
    }
    // 还需要增加每天的
    this.viewProvider.createOrUpdate({
      date: dayjs().format('YYYY-MM-DD'),
      viewer: newViewer,
      visited: newVisited,
    });
    //增加每个路径的。
    this.visitProvider.add({
      pathname: pathname,
      isNew: isNewVisitorByArticle,
    });
    return { visited: newVisited, viewer: newViewer };
  }

  async getAll(options?: { withWordCount?: boolean }) {
    if (options?.withWordCount) await this.refreshWords();
    return this.metaModel.findOne().exec();
  }

  async getSocialTypes() {
    return [
      {
        label: '哔哩哔哩',
        value: 'bilibili',
      },
      {
        label: '邮箱',
        value: 'email',
      },
      {
        label: 'GitHub',
        value: 'github',
      },
      {
        label: 'Gitee',
        value: 'gitee',
      },
      {
        label: '微信',
        value: 'wechat',
      },
      {
        label: '微信（暗色模式）',
        value: 'wechat-dark',
      },
      {
        label: '自定义',
        value: CUSTOM_SOCIAL_TYPE,
      },
    ];
  }
  async getTotalWords() {
    return (await this.getAll({ withWordCount: true }))?.totalWordCount || 0;
  }

  async update(updateMetaDto: Partial<Meta>) {
    return this.metaModel.updateOne({}, updateMetaDto);
  }
  async getAbout() {
    return (await this.getAll())?.about;
  }
  async getSiteInfo() {
    const raw = (await this.getAll())?.siteInfo as any;
    if (!raw) {
      return raw;
    }
    const siteInfo = typeof raw.toObject === 'function' ? raw.toObject() : { ...raw };
    return {
      ...siteInfo,
      articlesPerPage: sanitizeArticlesPerPage(siteInfo.articlesPerPage),
      friendLinkIntro: sanitizePageCopy(siteInfo.friendLinkIntro, ''),
      friendLinkApplyContent: sanitizePageCopy(siteInfo.friendLinkApplyContent, ''),
      aboutTitle: sanitizePageCopy(siteInfo.aboutTitle, ''),
    };
  }

  async getArticlesPerPage() {
    const siteInfo = await this.getSiteInfo();
    return sanitizeArticlesPerPage(siteInfo?.articlesPerPage);
  }
  async getRewards() {
    return (await this.getAll())?.rewards;
  }
  async getSocials() {
    return (await this.getAll())?.socials;
  }
  async getLinks() {
    return (await this.getAll())?.links;
  }

  async updateAbout(newContent: string) {
    return this.metaModel.updateOne(
      {},
      {
        about: {
          updatedAt: new Date(),
          content: newContent,
        },
      },
    );
  }

  async updateSiteInfo(updateSiteInfoDto: UpdateSiteInfoDto) {
    // @ts-ignore eslint-disable-next-line @typescript-eslint/ban-ts-comment
    const { name, password, ...updateDto } = updateSiteInfoDto;
    const oldSiteInfo = await this.getSiteInfo();
    const nextSiteInfo = { ...oldSiteInfo, ...updateDto } as any;
    nextSiteInfo.articlesPerPage = sanitizeArticlesPerPage(nextSiteInfo.articlesPerPage);
    nextSiteInfo.friendLinkIntro = sanitizePageCopy(
      (updateDto as any).friendLinkIntro,
      oldSiteInfo?.friendLinkIntro,
    );
    nextSiteInfo.friendLinkApplyContent = sanitizePageCopy(
      (updateDto as any).friendLinkApplyContent,
      oldSiteInfo?.friendLinkApplyContent,
    );
    nextSiteInfo.aboutTitle = sanitizePageCopy((updateDto as any).aboutTitle, oldSiteInfo?.aboutTitle);
    return this.metaModel.updateOne({}, { siteInfo: nextSiteInfo });
  }

  async addOrUpdateReward(addReward: Partial<RewardItem>) {
    const meta = await this.getAll();
    const toAdd: RewardItem = {
      updatedAt: new Date(),
      value: addReward.value,
      name: addReward.name,
    };
    const newRewards = [];
    let pushed = false;

    meta.rewards.forEach((r) => {
      if (r.name === toAdd.name) {
        pushed = true;
        newRewards.push(toAdd);
      } else {
        newRewards.push(r);
      }
    });
    if (!pushed) {
      newRewards.push(toAdd);
    }

    return this.metaModel.updateOne({}, { rewards: newRewards });
  }

  async deleteReward(name: string) {
    const meta = await this.getAll();
    const newRewards = [];
    meta.rewards.forEach((r) => {
      if (r.name !== name) {
        newRewards.push(r);
      }
    });
    return this.metaModel.updateOne({}, { rewards: newRewards });
  }

  async deleteSocial(type: SocialType) {
    const meta = await this.getAll();
    const newSocials = (meta.socials || []).filter((r) => !shouldDeleteSocial(r, type));
    return this.metaModel.updateOne({}, { socials: newSocials });
  }

  async addOrUpdateSocial(addSocial: Partial<SocialItem>) {
    const meta = await this.getAll();
    const toAdd = this.normalizeSocialItem(addSocial);
    const newSocials = [];
    let pushed = false;
    (meta.socials || []).forEach((r) => {
      if (sameSocialItem(r, toAdd)) {
        pushed = true;
        newSocials.push(toAdd);
      } else {
        newSocials.push(r);
      }
    });
    if (!pushed) {
      newSocials.push(toAdd);
    }

    return this.metaModel.updateOne({}, { socials: newSocials });
  }

  normalizeSocialItem(addSocial: Partial<SocialItem>): SocialItem {
    const rawType = String(addSocial.type || '').trim();
    const value = addSocial.value == null ? '' : String(addSocial.value);
    const label = typeof addSocial.label === 'string' ? addSocial.label.trim() : undefined;
    const icon = typeof addSocial.icon === 'string' ? addSocial.icon.trim() : undefined;
    const updatedAt = new Date();

    if (isBuiltinSocialType(rawType)) {
      return {
        updatedAt,
        value,
        type: rawType,
      };
    }

    const id =
      (typeof addSocial.id === 'string' && addSocial.id.trim()) ||
      (isCustomSocialType(rawType) && rawType !== CUSTOM_SOCIAL_TYPE ? rawType : '') ||
      generateSocialId();

    return {
      updatedAt,
      value,
      type: CUSTOM_SOCIAL_TYPE,
      id,
      ...(label ? { label } : {}),
      ...(icon ? { icon } : {}),
    };
  }
  async addOrUpdateLink(addLinkDto: Partial<LinkItem> & { oldName?: string }) {
    const meta = await this.getAll();
    const toAdd: LinkItem = {
      updatedAt: new Date(),
      url: addLinkDto.url,
      name: addLinkDto.name,
      desc: addLinkDto.desc,
      logo: addLinkDto.logo,
    };
    const lookupName = addLinkDto.oldName || addLinkDto.name;
    const newLinks = [];
    let pushed = false;

    (meta.links || []).forEach((r) => {
      if (r.name === lookupName) {
        pushed = true;
        newLinks.push(toAdd);
      } else {
        newLinks.push(r);
      }
    });
    if (!pushed) {
      newLinks.push(toAdd);
    }

    return this.metaModel.updateOne({}, { links: newLinks });
  }

  async deleteLink(name: string) {
    const meta = await this.getAll();
    const newLinks = [];
    (meta.links || []).forEach((r) => {
      if (r.name !== name) {
        newLinks.push(r);
      }
    });
    return this.metaModel.updateOne({}, { links: newLinks });
  }
}
