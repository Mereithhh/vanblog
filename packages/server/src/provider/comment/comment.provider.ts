import { planWalineImport } from './waline.migration';
import { listThreads, saveComment } from './waline.adapter';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  Inject,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { postNotificationWebhook, isRobotWebhook, WebhookOptions } from 'src/utils/notificationWebhook';
import { authorAddresses, sendCommentMail } from './comment.notifications';
import { MongoClient } from 'mongodb';
import { ArticleDocument } from 'src/scheme/article.schema';
import { tryParseNumericId } from 'src/utils/numericId';
import { CommentDocument, CommentStatus } from 'src/scheme/comment.schema';
import { CommentUserDocument } from 'src/scheme/commentUser.schema';
import { CommentReactionDocument } from 'src/scheme/commentReaction.schema';
import { SettingProvider } from '../setting/setting.provider';
import { MetaProvider } from '../meta/meta.provider';
import { PipelineProvider } from '../pipeline/pipeline.provider';
import { PluginProvider } from '../plugin/plugin.provider';
import { makeSalt, encryptPassword } from 'src/utils/crypto';
import { isForceLoginCommentEnabled } from 'src/utils/walineLogin';
import {
  buildWalineClientOptionsFromOtherConfig,
  parseWalineOtherConfig,
} from 'src/utils/walineExtra';
import { config as appConfig } from 'src/config';
import { DATABASE_CONFIG_TOKEN, ResolvedDatabaseConfig } from 'src/database/database.module';
import {
  containsForbiddenWord,
  escapeCommentHtml,
  hashVisitorIdentity,
  normalizeCommentUrl,
  parseUserAgentSummary,
  renderCommentMarkdown,
  resolveCommentAvatar,
  sanitizeLinkUrl,
} from './comment.utils';

export interface CreateCommentInput {
  url: string;
  comment: string;
  nick?: string;
  mail?: string;
  link?: string;
  pid?: number;
  rid?: number;
}

export interface CommentRuntimeSetting extends WebhookOptions {
  forceLoginComment: boolean;
  commentAudit: boolean;
  requireEmail: boolean;
  forbiddenWords: string[];
  ipQps: number;
  wordLimit: number;
  pageSize: number;
  enableReaction: boolean;
  reactions: string[];
  avatarCdn: string;
  meta: string[];
  requiredMeta: string[];
  webhook: string;
  smtpEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  authorEmail: string;
  senderName: string;
  senderEmail: string;
  extraClientOptions: Record<string, any>;
}

const DEFAULT_REACTIONS = ['👍', '❤️', '😄', '🎉', '🤔', '👀'];

type CommentLink = Pick<CommentDocument, 'id' | 'pid' | 'rid'>;

// Starting from approved roots also excludes orphans and cycles without per-level DB queries.
function visibleComments<T extends CommentLink>(approved: T[]): T[] {
  const visible = new Set<number>();
  const children = new Map<number, number[]>();
  for (const row of approved) {
    const parent = row.pid || row.rid;
    if (!parent) visible.add(row.id);
    else {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(row.id);
    }
  }
  for (const id of visible) {
    for (const child of children.get(id) || []) visible.add(child);
  }
  return approved.filter((row) => visible.has(row.id));
}

@Injectable()
export class CommentProvider {
  private readonly logger = new Logger(CommentProvider.name);
  private readonly rateLimitMap = new Map<string, number>();

  constructor(
    @InjectModel('Comment') private readonly commentModel: Model<CommentDocument>,
    @InjectModel('CommentUser') private readonly commentUserModel: Model<CommentUserDocument>,
    @InjectModel('CommentReaction') private readonly reactionModel: Model<CommentReactionDocument>,
    private readonly settingProvider: SettingProvider,
    private readonly metaProvider: MetaProvider,
    private readonly jwtService: JwtService,
    @InjectModel('Article') private readonly articleModel: Model<ArticleDocument>,
    @Optional() private readonly pipelineProvider?: PipelineProvider,
    @Optional() @Inject(DATABASE_CONFIG_TOKEN) private readonly dbConfig?: ResolvedDatabaseConfig,
    @Optional() private readonly pluginProvider?: PluginProvider,
  ) {}

  async getRuntimeSetting(): Promise<CommentRuntimeSetting> {
    const raw: any = (await this.settingProvider.getWalineSetting()) || {};
    const extra = parseWalineOtherConfig(raw.otherConfig) || {};
    const forceLoginComment = isForceLoginCommentEnabled(raw.forceLoginComment);

    const requireEmail = Boolean(
      raw.requireEmail === true ||
      raw.requireEmail === 'true' ||
      (Array.isArray(extra.requiredMeta) && extra.requiredMeta.includes('mail')),
    );

    const requiredMeta: string[] = Array.isArray(extra.requiredMeta)
      ? extra.requiredMeta.map(String)
      : requireEmail
        ? ['nick', 'mail']
        : ['nick'];

    const meta: string[] = Array.isArray(extra.meta)
      ? extra.meta.map(String)
      : ['nick', 'mail', 'link'];

    const forbiddenRaw = raw.forbiddenWords ?? extra.FORBIDDEN_WORDS ?? [];
    const forbiddenWords = Array.isArray(forbiddenRaw)
      ? forbiddenRaw.map(String).filter(Boolean)
      : String(forbiddenRaw || '')
          .split(/[\n,，]/)
          .map((s) => s.trim())
          .filter(Boolean);

    const ipQps = Number(raw.ipQps ?? extra.IPQPS ?? 10) || 0;
    const wordLimit = Number(raw.wordLimit ?? extra.wordLimit ?? 0) || 0;
    const pageSize = Math.min(50, Math.max(1, Number(raw.pageSize ?? extra.pageSize ?? 10) || 10));
    const commentAudit = Boolean(
      raw.commentAudit === true ||
      raw.commentAudit === 'true' ||
      extra.COMMENT_AUDIT === true ||
      extra.COMMENT_AUDIT === 'true',
    );
    const enableReaction =
      raw.enableReaction === false || raw.enableReaction === 'false' || extra.reaction === false
        ? false
        : true;
    const reactions =
      Array.isArray(raw.reactions) && raw.reactions.length
        ? raw.reactions.map(String)
        : Array.isArray(extra.reaction) && extra.reaction.length
          ? extra.reaction.map(String)
          : DEFAULT_REACTIONS;

    return {
      forceLoginComment,
      commentAudit,
      requireEmail,
      forbiddenWords,
      ipQps,
      wordLimit,
      pageSize,
      enableReaction,
      reactions,
      avatarCdn: String(raw.avatarCdn || extra.GRAVATAR_STR || 'https://cravatar.cn/avatar'),
      meta,
      requiredMeta,
      webhook: String(raw.webhook || '').trim(),
      webhookProvider: raw.webhookProvider,
      webhookKeyword: raw.webhookKeyword,
      webhookSecret: raw.webhookSecret,
      smtpEnabled: Boolean(raw['smtp.enabled'] === true || raw['smtp.enabled'] === 'true'),
      smtpHost: String(raw['smtp.host'] || '').trim(),
      smtpPort: Number(raw['smtp.port'] ?? 465),
      smtpUser: String(raw['smtp.user'] || '').trim(),
      smtpPassword: String(raw['smtp.password'] || ''),
      authorEmail: String(raw.authorEmail || '').trim(),
      senderName: String(raw['sender.name'] || '').trim(),
      senderEmail: String(raw['sender.email'] || '').trim(),
      extraClientOptions: buildWalineClientOptionsFromOtherConfig(raw.otherConfig),
    };
  }

  async getPublicCommentConfig() {
    const cfg = await this.getRuntimeSetting();
    return {
      builtin: true,
      forceLoginComment: cfg.forceLoginComment,
      requireEmail: cfg.requireEmail,
      commentAudit: cfg.commentAudit,
      wordLimit: cfg.wordLimit,
      pageSize: cfg.pageSize,
      meta: cfg.meta,
      requiredMeta: cfg.requiredMeta,
      enableReaction: cfg.enableReaction,
      reactions: cfg.reactions,
      avatarCdn: cfg.avatarCdn,
      ...cfg.extraClientOptions,
      login: cfg.forceLoginComment ? 'force' : 'enable',
    };
  }

  // Imports and posts both allocate sequential IDs from the same collection.
  private commentWrites: Promise<void> = Promise.resolve();

  private serializeCommentWrite<T>(write: () => Promise<T>) {
    const result = this.commentWrites.then(write);
    this.commentWrites = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  private async getNextCommentId(): Promise<number> {
    const [last] = await this.commentModel.find({}).sort({ id: -1 }).limit(1).exec();
    return last ? Number(last.id) + 1 : 1;
  }

  private async getNextCommentUserId(): Promise<number> {
    const [last] = await this.commentUserModel.find({}).sort({ id: -1 }).limit(1).exec();
    return last ? Number(last.id) + 1 : 1;
  }

  verifyAuthHeader(
    authHeader?: string,
    tokenHeader?: string,
  ): {
    isAdmin: boolean;
    userId?: number;
    nick?: string;
    mail?: string;
    link?: string;
    avatar?: string;
  } | null {
    const raw = String(authHeader || tokenHeader || '').trim();
    if (!raw) return null;
    const token = raw.replace(/^Bearer\s+/i, '').trim();
    if (!token) return null;
    try {
      const payload: any = this.jwtService.verify(token);
      if (payload?.commentUser) {
        return {
          isAdmin: payload.type === 'administrator',
          userId: payload.sub,
          nick: payload.displayName,
          mail: payload.email,
          link: payload.url || '',
          avatar: payload.avatar || '',
        };
      }
      // Standard VanBlog admin / collaborator JWT
      if (payload?.name !== undefined) {
        return {
          isAdmin: true,
          userId: payload.id ?? payload.sub ?? 0,
          nick: payload.nickname || payload.name || '博主',
          mail: '',
          link: '',
        };
      }
    } catch {
      return null;
    }
    return null;
  }

  async registerCommentUser(dto: {
    displayName: string;
    email: string;
    password: string;
    url?: string;
  }) {
    const email = String(dto.email || '')
      .trim()
      .toLowerCase();
    const displayName = String(dto.displayName || '').trim();
    const password = String(dto.password || '');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('请输入有效的邮箱地址');
    }
    if (!displayName || displayName.length > 40) {
      throw new BadRequestException('昵称不能为空且不超过 40 字符');
    }
    if (password.length < 6) {
      throw new BadRequestException('密码长度至少 6 位');
    }
    const existing = await this.commentUserModel.findOne({ email }).exec();
    if (existing) {
      throw new BadRequestException('该邮箱已注册');
    }
    const id = await this.getNextCommentUserId();
    const salt = makeSalt();
    const passwordHash = encryptPassword(email, password, salt);
    const avatar = resolveCommentAvatar(email);
    const user = await this.commentUserModel.create({
      id,
      displayName,
      email,
      url: sanitizeLinkUrl(dto.url),
      passwordHash,
      salt,
      avatar,
      type: 'guest',
      label: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const token = this.jwtService.sign({
      commentUser: true,
      sub: user.id,
      displayName: user.displayName,
      email: user.email,
      url: user.url,
      avatar: user.avatar,
      type: user.type,
    });
    return {
      token,
      user: {
        id: user.id,
        displayName: user.displayName,
        email: user.email,
        url: user.url,
        avatar: user.avatar,
        type: user.type,
      },
    };
  }

  async loginCommentUser(dto: { email: string; password: string }) {
    const email = String(dto.email || '')
      .trim()
      .toLowerCase();
    const password = String(dto.password || '');
    const user = await this.commentUserModel.findOne({ email }).exec();
    if (!user) {
      throw new HttpException('邮箱或密码错误', HttpStatus.UNAUTHORIZED);
    }
    const check = encryptPassword(email, password, user.salt);
    if (check !== user.passwordHash) {
      throw new HttpException('邮箱或密码错误', HttpStatus.UNAUTHORIZED);
    }
    const token = this.jwtService.sign({
      commentUser: true,
      sub: user.id,
      displayName: user.displayName,
      email: user.email,
      url: user.url,
      avatar: user.avatar,
      type: user.type,
    });
    return {
      token,
      user: {
        id: user.id,
        displayName: user.displayName,
        email: user.email,
        url: user.url,
        avatar: user.avatar,
        type: user.type,
      },
    };
  }

  private formatPublicComment(doc: any, visitorKey: string, cfg: CommentRuntimeSetting) {
    const likedBy = Array.isArray(doc.likedBy) ? doc.likedBy : [];
    return {
      objectId: String(doc.id),
      id: doc.id,
      url: doc.url,
      nick: doc.nick,
      link: doc.link || '',
      avatar: doc.avatar || resolveCommentAvatar(doc.mail, '', cfg.avatarCdn),
      comment: doc.comment,
      rawComment: doc.rawComment || '',
      os: doc.os || '',
      browser: doc.browser || '',
      pid: doc.pid ?? null,
      rid: doc.rid ?? null,
      sticky: Boolean(doc.sticky),
      like: Number(doc.like || 0),
      liked: visitorKey ? likedBy.includes(visitorKey) : false,
      isAdmin: Boolean(doc.isAdmin),
      type: doc.isAdmin ? 'administrator' : 'guest',
      label: doc.isAdmin ? '博主' : '',
      status: doc.status,
      time: doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now(),
      createdAt: doc.createdAt,
      children: [] as any[],
    };
  }

  // Legacy archives linked to numeric IDs. Match the article router's pathname-first
  // lookup, including the case where a different article owns a numeric pathname.
  private async discussionPaths(paths: string[], writing = false): Promise<string[][]> {
    const keys = paths.map((path) => {
      const slug = /^\/post\/([^/]+)$/.exec(path)?.[1];
      if (!slug) return '';
      try {
        return decodeURIComponent(slug);
      } catch {
        return '';
      }
    });
    const names = [...new Set(keys.filter(Boolean))];
    if (!names.length) return paths.map((path) => [path]);
    const ids = names.map(tryParseNumericId).filter((id) => id !== null);
    const articles = await this.articleModel
      .find(
        { deleted: { $ne: true }, $or: [{ pathname: { $in: names } }, { id: { $in: ids } }] },
        { id: 1, pathname: 1, disableComments: 1 },
      )
      .exec();
    const byName = new Map(articles.map((a) => [a.pathname, a]));
    const byId = new Map(articles.map((a) => [a.id, a]));
    const check = articles.map((a) => String(a.id)).filter((id) => !names.includes(id));
    if (check.length) {
      const owners = await this.articleModel
        .find({ deleted: { $ne: true }, pathname: { $in: check } }, { pathname: 1, id: 1 })
        .exec();
      for (const owner of owners) byName.set(owner.pathname, owner);
    }

    return paths.map((path, index) => {
      const key = keys[index];
      const numericId = tryParseNumericId(key);
      const article = byName.get(key) || (numericId == null ? undefined : byId.get(numericId));
      if (!key || !article) return [path];
      if (writing && article.disableComments) throw new ForbiddenException('评论已关闭');
      const aliases = new Set<string>();
      if (article.pathname) {
        aliases.add(`/post/${article.pathname}`);
        aliases.add(`/post/${encodeURIComponent(article.pathname)}`);
      }
      const owner = byName.get(String(article.id));
      if (!owner || owner.id === article.id) aliases.add(`/post/${article.id}`);
      aliases.add(path);
      return [...aliases];
    });
  }

  async listPublicComments(params: {
    path: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    visitorKey?: string;
  }) {
    const cfg = await this.getRuntimeSetting();
    const url = normalizeCommentUrl(params.path);
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(params.pageSize) || cfg.pageSize || 10));
    const sortBy = params.sortBy || 'insertedAt_desc';

    const [paths] = await this.discussionPaths([url]);
    const approved = await this.commentModel
      .find({ url: { $in: paths }, status: 'approved' })
      .sort({ createdAt: 1 })
      .exec();

    const allApproved = visibleComments(approved);
    const result = await listThreads(
      allApproved,
      url,
      Number.isSafeInteger(page) ? page : 1,
      Math.floor(pageSize),
      sortBy,
    );
    const byId = new Map(allApproved.map((row) => [Number(row.id), row]));
    const format = (id: unknown) =>
      this.formatPublicComment(byId.get(Number(id)), params.visitorKey || '', cfg);
    return {
      ...result,
      data: result.data.map((root) => ({
        ...format(root.objectId),
        children: (
          root.children as Array<{ objectId: number; reply_user?: { nick?: string } }>
        ).map((child) => ({
          ...format(child.objectId),
          replyTo: child.reply_user?.nick,
        })),
      })),
    };
  }

  async getCommentCounts(urls: string[]): Promise<number[]> {
    const normalized = urls.map((u) => normalizeCommentUrl(u));
    const groups = await this.discussionPaths(normalized);
    const all = await this.commentModel
      .find({ status: 'approved', url: { $in: groups.flat() } }, { url: 1, id: 1, pid: 1, rid: 1 })
      .exec();
    const map = new Map<string, number>();
    for (const c of visibleComments(all)) {
      const key = normalizeCommentUrl(c.url);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return groups.map((paths) => paths.reduce((sum, path) => sum + (map.get(path) || 0), 0));
  }

  async getRecentComments(count = 10, paths?: Map<string, string>) {
    const cfg = await this.getRuntimeSetting();
    const limit = Math.min(50, Math.max(1, Number(count) || 10));
    const links = await this.commentModel
      .find({ status: 'approved' }, { id: 1, pid: 1, rid: 1, url: 1 })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    const ids = visibleComments(paths ? links.filter((row) => paths.has(row.url)) : links)
      .slice(0, limit)
      .map((row) => row.id);
    const items = await this.commentModel
      .find({ status: 'approved', id: { $in: ids } })
      .sort({ createdAt: -1 })
      .exec();
    return items.map((doc) => this.formatPublicComment(doc, '', cfg));
  }

  private async visibleParent(id: number, paths: string[]) {
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    const approved = await this.commentModel
      .find({ url: { $in: paths }, status: 'approved' })
      .exec();
    return visibleComments(approved).find((row) => row.id === id);
  }

  async createComment(
    input: CreateCommentInput,
    meta: {
      ip?: string;
      ua?: string;
      authUser?: ReturnType<CommentProvider['verifyAuthHeader']>;
    },
  ) {
    const cfg = await this.getRuntimeSetting();

    if (cfg.forceLoginComment && !meta.authUser) {
      throw new ForbiddenException('站点已开启强制登录后评论，请先登录');
    }

    const rawComment = String(input.comment || '').trim();
    if (!rawComment) {
      throw new BadRequestException('评论内容不能为空');
    }
    if (cfg.wordLimit > 0 && rawComment.length > cfg.wordLimit) {
      throw new BadRequestException(`评论字数不能超过 ${cfg.wordLimit} 字`);
    }

    const nick = String(meta.authUser?.nick || input.nick || '').trim();
    const mail = String(meta.authUser?.mail || input.mail || '').trim();
    const link = sanitizeLinkUrl(meta.authUser?.link || input.link || '');

    if (!nick) {
      throw new BadRequestException('请填写昵称');
    }
    if (!meta.authUser && cfg.requiredMeta.includes('mail') && !mail) {
      throw new BadRequestException('请填写邮箱地址');
    }
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      throw new BadRequestException('邮箱格式不正确');
    }

    // IP QPS rate limiting (skip for admin)
    const rateKey = meta.ip || 'local';
    if (!meta.authUser?.isAdmin && cfg.ipQps > 0) {
      const now = Date.now();
      const last = this.rateLimitMap.get(rateKey) || 0;
      if (now - last < cfg.ipQps * 1000) {
        throw new HttpException(
          `发表评论过于频繁，请 ${cfg.ipQps} 秒后再试`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      this.rateLimitMap.set(rateKey, now);
    }

    const [paths] = await this.discussionPaths([normalizeCommentUrl(input.url)], true);
    const hasForbidden =
      containsForbiddenWord(rawComment, cfg.forbiddenWords) ||
      containsForbiddenWord(nick, cfg.forbiddenWords);

    const uaInfo = parseUserAgentSummary(meta.ua);
    const renderedHtml = renderCommentMarkdown(rawComment);
    const avatar = resolveCommentAvatar(mail, meta.authUser?.avatar, cfg.avatarCdn);

    const { created, parentComment } = await this.serializeCommentWrite(async () => {
      const parentId = input.pid || input.rid;
      const parentComment = parentId ? await this.visibleParent(Number(parentId), paths) : null;
      if (parentId && !parentComment) {
        throw new BadRequestException('找不到本页要回复的评论，或评论尚未公开');
      }
      // Keep the thread intact even if the article's pathname changes later.
      const url = parentComment?.url ?? paths[0];
      const pid = parentComment?.id;
      const rid = parentComment?.rid || pid;
      const created = await saveComment(
        { url, nick, mail, link, pid, rid, comment: rawComment },
        {
          audit: cfg.commentAudit && !meta.authUser?.isAdmin,
          spam: hasForbidden,
          parent: parentComment,
          duplicate: () =>
            this.commentModel
              .findOne({ url: { $in: paths }, nick, mail, link, rawComment, pid: pid ?? null })
              .exec(),
          persist: async (status) =>
            this.commentModel.create({
              id: await this.getNextCommentId(),
              url,
              nick,
              mail,
              link,
              ip: meta.ip || '',
              ua: meta.ua || '',
              os: uaInfo.os,
              browser: uaInfo.browser,
              comment: renderedHtml,
              rawComment,
              status,
              pid,
              rid,
              sticky: false,
              like: 0,
              likedBy: [],
              userId: meta.authUser?.userId,
              isAdmin: Boolean(meta.authUser?.isAdmin),
              ...(pid ? { replyMailPending: status === 'waiting' } : {}),
              avatar,
              createdAt: new Date(),
              updatedAt: new Date(),
            }),
        },
      );
      return { created, parentComment };
    });

    // Fire async notifications without blocking HTTP response
    this.dispatchNotifications(created, parentComment, cfg).catch((err) => {
      this.logger.warn(`Comment notification error: ${err?.message || err}`);
    });

    const visitorKey = hashVisitorIdentity(meta.ip || '', meta.ua || '', meta.authUser?.userId);
    return this.formatPublicComment(created, visitorKey, cfg);
  }

  async testNotification(channel: 'smtp' | 'webhook') {
    const cfg = await this.getRuntimeSetting();
    const siteInfo = await this.metaProvider.getSiteInfo();
    const siteName = siteInfo?.siteName || 'VanBlog';
    if (channel === 'smtp') {
      return sendCommentMail(cfg, siteName, {
        to: cfg.authorEmail,
        subject: `[${siteName}] 评论通知测试`,
        html: '<p>这是 VanBlog 发送的测试邮件，未创建评论。</p>',
      });
    }
    if (channel === 'webhook') {
      return postNotificationWebhook(
        cfg.webhook,
        {
          type: 'new_comment',
          data: {
            test: true,
            comment: {
              id: 0,
              url: '/',
              pageUrl: siteInfo?.baseUrl || '/',
              nick: 'VanBlog',
              comment: '评论通知测试',
              status: 'approved',
              createdAt: new Date(),
            },
            reply: null,
          },
        },
        cfg,
        siteInfo?.baseUrl,
      );
    }
    throw new BadRequestException('请选择 SMTP 或 Webhook');
  }

  private async dispatchNotifications(
    comment: CommentDocument,
    parent: CommentDocument | null,
    cfg: CommentRuntimeSetting,
    replyOnly = false,
  ) {
    if (comment.status === 'spam') return;
    if (!replyOnly) this.dispatchCommentHooks(comment, cfg);
    if (!cfg.webhook && !cfg.smtpEnabled) return;
    const siteInfo = await this.metaProvider.getSiteInfo();
    const siteName = siteInfo?.siteName || 'VanBlog';
    const baseUrl = (siteInfo?.baseUrl || '').replace(/\/+$/, '');
    const pageUrl = `${baseUrl}${comment.url}`;
    if (cfg.webhook && !replyOnly) {
      postNotificationWebhook(
        cfg.webhook,
        {
          type: 'new_comment',
          data: {
            comment: {
              id: comment.id,
              url: comment.url,
              pageUrl,
              nick: comment.nick,
              mail: comment.mail,
              comment: comment.rawComment,
              status: comment.status,
              createdAt: comment.createdAt,
            },
            reply: parent ? { id: parent.id, nick: parent.nick, comment: parent.rawComment } : null,
          },
        },
        cfg,
        baseUrl,
      ).catch((err) => this.logger.warn(err.message));
    }
    if (!cfg.smtpEnabled) return;
    const nick = escapeCommentHtml(comment.nick);
    const link = `<a href="${escapeCommentHtml(pageUrl)}">${escapeCommentHtml(comment.url)}</a>`;
    const quote = `<blockquote>${comment.comment}</blockquote>`;
    // A visitor can type any address, including the author's. Only trust the authenticated role.
    const notifyAuthor = !comment.isAdmin && !!cfg.authorEmail;
    if (notifyAuthor && !replyOnly) {
      sendCommentMail(cfg, siteName, {
        to: cfg.authorEmail,
        subject: `[${siteName}] 收到来自 ${comment.nick} 的新评论`,
        html: `<p><strong>${nick}</strong> 在 ${link} 发表了评论：</p>${quote}<p><a href="${escapeCommentHtml(baseUrl)}/admin/site/comment">前往后台管理评论</a></p>`,
      }).catch((err) => this.logger.warn(err.message));
    }
    const replyTo = parent?.mail?.trim();
    if (
      replyTo &&
      comment.status === 'approved' &&
      replyTo.toLowerCase() !== comment.mail?.toLowerCase() &&
      !authorAddresses(cfg.authorEmail).includes(replyTo.toLowerCase())
    ) {
      sendCommentMail(cfg, siteName, {
        to: replyTo,
        reply: true,
        subject: `[${siteName}] ${comment.nick} 回复了您的评论`,
        html: `<p><strong>${nick}</strong> 回复了您在 ${link} 的评论：</p>${quote}<p><a href="${escapeCommentHtml(pageUrl)}">查看完整对话</a></p>`,
      }).catch((err) => this.logger.warn(err.message));
    }
  }

  private dispatchCommentHooks(comment: CommentDocument, cfg: CommentRuntimeSetting) {
    const payload = {
      comment: {
        id: comment.id,
        url: comment.url,
        nick: comment.nick,
        content: comment.rawComment,
        status: comment.status,
      },
    };
    // A slow or failing hook must not delay mail or another channel.
    this.pipelineProvider
      ?.dispatchEvent('afterComment', payload)
      .catch(() => this.logger.warn('Comment pipeline failed'));
    // Keep the two legacy JSON event types distinct, but avoid posting the
    // same human-readable alert twice when both settings name the same bot.
    const directRobot = isRobotWebhook(cfg.webhook, cfg.webhookProvider);
    this.pluginProvider
      ?.runHook('afterComment', payload, undefined, directRobot ? cfg.webhook : undefined)
      .catch(() => this.logger.warn('Comment plugin dispatch failed'));
  }

  async toggleLike(commentId: number, visitorKey: string, explicitLike?: boolean) {
    const doc = await this.commentModel.findOne({ id: Number(commentId) }).exec();
    if (!doc) {
      throw new NotFoundException('评论不存在');
    }
    const likedBy: string[] = Array.isArray(doc.likedBy) ? [...doc.likedBy] : [];
    const alreadyLiked = likedBy.includes(visitorKey);

    let nextLiked: boolean;
    if (typeof explicitLike === 'boolean') {
      nextLiked = explicitLike;
    } else {
      nextLiked = !alreadyLiked;
    }

    let likeCount = Number(doc.like || 0);
    if (nextLiked && !alreadyLiked) {
      likedBy.push(visitorKey);
      likeCount += 1;
    } else if (!nextLiked && alreadyLiked) {
      const idx = likedBy.indexOf(visitorKey);
      if (idx >= 0) likedBy.splice(idx, 1);
      likeCount = Math.max(0, likeCount - 1);
    }

    await this.commentModel.updateOne(
      { id: Number(commentId) },
      { like: likeCount, likedBy, updatedAt: new Date() },
    );

    return {
      id: doc.id,
      objectId: String(doc.id),
      like: likeCount,
      liked: nextLiked,
    };
  }

  async getReactions(rawUrl: string, visitorKey: string) {
    const cfg = await this.getRuntimeSetting();
    const url = normalizeCommentUrl(rawUrl);
    const docs = await this.reactionModel.find({ url }).exec();
    const byIndex = new Map<number, any>();
    for (const d of docs) {
      byIndex.set(Number(d.reactionIndex), d);
    }
    const items = cfg.reactions.map((emoji, idx) => {
      const rec = byIndex.get(idx);
      const voters: string[] = Array.isArray(rec?.voters) ? rec.voters : [];
      return {
        index: idx,
        emoji,
        count: Number(rec?.count || 0),
        active: visitorKey ? voters.includes(visitorKey) : false,
      };
    });
    return {
      enabled: cfg.enableReaction,
      url,
      items,
    };
  }

  async toggleReaction(rawUrl: string, reactionIndex: number, visitorKey: string) {
    const cfg = await this.getRuntimeSetting();
    const idx = Number(reactionIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= cfg.reactions.length) {
      throw new BadRequestException('无效的表情反应索引');
    }
    const url = normalizeCommentUrl(rawUrl);
    const existing = await this.reactionModel.findOne({ url, reactionIndex: idx }).exec();
    if (!existing) {
      await this.reactionModel.create({
        url,
        reactionIndex: idx,
        count: 1,
        voters: [visitorKey],
        updatedAt: new Date(),
      });
    } else {
      const voters: string[] = Array.isArray(existing.voters) ? [...existing.voters] : [];
      const pos = voters.indexOf(visitorKey);
      let count = Number(existing.count || 0);
      if (pos >= 0) {
        voters.splice(pos, 1);
        count = Math.max(0, count - 1);
      } else {
        voters.push(visitorKey);
        count += 1;
      }
      await this.reactionModel.updateOne(
        { url, reactionIndex: idx },
        { count, voters, updatedAt: new Date() },
      );
    }
    return this.getReactions(url, visitorKey);
  }

  // ---- Admin Operations ----

  async listAdminComments(query: {
    page?: number;
    pageSize?: number;
    status?: string;
    keyword?: string;
    url?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));
    const filter: Record<string, any> = {};
    if (query.status && ['approved', 'waiting', 'spam'].includes(query.status)) {
      filter.status = query.status;
    }
    if (query.url) {
      filter.url = { $regex: query.url, $options: 'i' };
    }
    if (query.keyword) {
      const kw = query.keyword.trim();
      if (kw) {
        filter.$or = [
          { nick: { $regex: kw, $options: 'i' } },
          { mail: { $regex: kw, $options: 'i' } },
          { rawComment: { $regex: kw, $options: 'i' } },
          { comment: { $regex: kw, $options: 'i' } },
          { url: { $regex: kw, $options: 'i' } },
        ];
      }
    }

    const total = await this.commentModel.countDocuments(filter).exec();
    const items = await this.commentModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .exec();

    const [approvedCount, waitingCount, spamCount, links] = await Promise.all([
      this.commentModel.countDocuments({ status: 'approved' }).exec(),
      this.commentModel.countDocuments({ status: 'waiting' }).exec(),
      this.commentModel.countDocuments({ status: 'spam' }).exec(),
      this.commentModel
        .find(
          { status: 'approved', url: { $in: items.map((item) => item.url) } },
          { id: 1, pid: 1, rid: 1 },
        )
        .lean()
        .exec(),
    ]);
    const visibleIds = new Set(visibleComments(links).map((row) => row.id));

    return {
      total,
      page,
      pageSize,
      stats: {
        total: approvedCount + waitingCount + spamCount,
        approved: approvedCount,
        waiting: waitingCount,
        spam: spamCount,
      },
      data: items.map((row) => ({ ...row.toObject(), canReply: visibleIds.has(row.id) })),
    };
  }

  // Only legacy replies lack the flag. Mark them on their first transition so that
  // re-moderating an already published reply cannot replay a historic email.
  private async prepareReplyMail(ids: number[], status: CommentStatus) {
    if (status !== 'approved' && status !== 'waiting') return;
    const approving = status === 'approved';
    await this.commentModel.updateMany(
      {
        id: { $in: ids },
        pid: { $gt: 0 },
        status: approving ? 'waiting' : 'approved',
        replyMailPending: { $exists: false },
      },
      { replyMailPending: approving },
    );
  }

  // A parent can be approved after its replies. Claim only newly visible pending mail.
  private async notifyApprovedReplies(ids: number[]) {
    const cfg = await this.getRuntimeSetting();
    const changed = await this.commentModel
      .find({ id: { $in: ids } }, { id: 1, rid: 1 })
      .lean()
      .exec();
    const roots = [...new Set(changed.map((row) => row.rid || row.id))];
    const approved = await this.commentModel
      .find({
        status: 'approved',
        $or: [{ id: { $in: roots } }, { rid: { $in: roots } }],
      })
      .exec();
    const visible = visibleComments(approved);
    const byId = new Map(visible.map((row) => [row.id, row]));
    for (const row of visible) {
      if (!row.replyMailPending || !row.pid) continue;
      const parent = byId.get(row.pid);
      if (!parent || parent.url !== row.url) continue;
      const reply = await this.commentModel
        .findOneAndUpdate(
          { _id: row._id, status: 'approved', replyMailPending: true },
          { replyMailPending: false },
          { new: true },
        )
        .exec();
      // Approval consumes the pending event even when email is disabled.
      if (reply && cfg.smtpEnabled) await this.dispatchNotifications(reply, parent, cfg, true);
    }
  }

  async updateAdminComment(
    id: number,
    patch: {
      status?: CommentStatus;
      sticky?: boolean;
      rawComment?: string;
      nick?: string;
      mail?: string;
      link?: string;
    },
  ) {
    const doc = await this.commentModel.findOne({ id: Number(id) }).exec();
    if (!doc) {
      throw new NotFoundException('评论不存在');
    }
    const update: Record<string, any> = { updatedAt: new Date() };
    if (patch.status && ['approved', 'waiting', 'spam'].includes(patch.status)) {
      update.status = patch.status;
    }
    if (typeof patch.sticky === 'boolean') {
      update.sticky = patch.sticky;
    }
    if (typeof patch.rawComment === 'string') {
      update.rawComment = patch.rawComment;
      update.comment = renderCommentMarkdown(patch.rawComment);
    }
    if (typeof patch.nick === 'string') update.nick = patch.nick;
    if (typeof patch.mail === 'string') update.mail = patch.mail;
    if (typeof patch.link === 'string') update.link = sanitizeLinkUrl(patch.link);

    if (doc.pid && update.status) await this.prepareReplyMail([doc.id], update.status);
    await this.commentModel.updateOne({ id: Number(id) }, update);
    if (doc.status !== 'approved' && update.status === 'approved') {
      this.notifyApprovedReplies([doc.id]).catch(() =>
        this.logger.warn('Reply notification failed'),
      );
    }
    return this.commentModel.findOne({ id: Number(id) }).exec();
  }

  async replyAsAdmin(parentId: number, content: string, adminUser: any) {
    const parent = await this.commentModel.findOne({ id: Number(parentId) }).exec();
    if (!parent) {
      throw new NotFoundException('要回复的评论不存在');
    }
    const siteInfo = await this.metaProvider.getSiteInfo();
    const cfg = await this.getRuntimeSetting();
    return this.createComment(
      {
        url: parent.url,
        comment: content,
        pid: parent.id,
        rid: parent.rid || parent.id,
      },
      {
        ip: '127.0.0.1',
        ua: 'VanBlog Admin',
        authUser: {
          isAdmin: true,
          userId: adminUser?.id ?? 0,
          nick: siteInfo?.author || adminUser?.nickname || adminUser?.name || '博主',
          mail: authorAddresses(cfg.authorEmail)[0] || '',
          link: siteInfo?.baseUrl || '',
          avatar: siteInfo?.authorLogo || '',
        },
      },
    );
  }

  private deleteThreads(ids: number[]) {
    return this.serializeCommentWrite(async () => {
      // Follow immediate parents and legacy root links. A Set visits each descendant just once.
      const links = await this.commentModel.find({}, { id: 1, pid: 1, rid: 1 }).lean().exec();
      const children = new Map<number, number[]>();
      for (const row of links) {
        for (const parent of [row.pid, row.rid]) {
          if (!parent) continue;
          if (!children.has(parent)) children.set(parent, []);
          children.get(parent).push(row.id);
        }
      }
      const selected = new Set(ids);
      for (const id of selected) {
        for (const child of children.get(id) || []) selected.add(child);
      }
      const result = await this.commentModel.deleteMany({ id: { $in: [...selected] } });
      return result.deletedCount;
    });
  }

  async deleteComment(id: number) {
    if (!Number.isSafeInteger(id) || id <= 0) throw new BadRequestException('评论编号无效');
    await this.deleteThreads([id]);
    return { deleted: true };
  }

  async batchOperate(ids: number[], action: 'approve' | 'waiting' | 'spam' | 'delete') {
    const numIds = [
      ...new Set(
        (Array.isArray(ids) ? ids : [])
          .map(tryParseNumericId)
          .filter((n) => Number.isSafeInteger(n) && n > 0),
      ),
    ];
    if (!numIds.length) return { count: 0 };
    if (action === 'delete') {
      return { count: await this.deleteThreads(numIds) };
    }
    const statusMap: Record<string, CommentStatus> = {
      approve: 'approved',
      waiting: 'waiting',
      spam: 'spam',
    };
    const status = statusMap[action];
    if (!status) throw new BadRequestException('不支持的批量操作');
    const filter = { id: { $in: numIds } };
    await this.prepareReplyMail(numIds, status);
    const result = await this.commentModel.updateMany(filter, { status, updatedAt: new Date() });
    if (status === 'approved') {
      this.notifyApprovedReplies(numIds).catch(() =>
        this.logger.warn('Batch reply notification failed'),
      );
    }
    return { count: result.matchedCount };
  }

  async exportAllComments() {
    return this.commentModel.find({}).sort({ id: 1 }).exec();
  }

  async importComments(comments: any[]) {
    if (!Array.isArray(comments) || !comments.length) return 0;
    let imported = 0;
    let nextId = await this.getNextCommentId();
    for (const item of comments) {
      if (!item || !item.url) continue;
      const existing = item.legacyId
        ? await this.commentModel.findOne({ legacyId: item.legacyId }).exec()
        : item.id
          ? await this.commentModel.findOne({ id: Number(item.id) }).exec()
          : null;
      if (existing) continue;
      const id = item.id ? Number(item.id) : nextId++;
      if (id >= nextId) nextId = id + 1;
      await this.commentModel.create({
        ...item,
        id,
        url: normalizeCommentUrl(item.url),
        rawComment: item.rawComment || item.comment || '',
        comment: item.comment || renderCommentMarkdown(item.rawComment || ''),
        status: item.status === 'waiting' || item.status === 'spam' ? item.status : 'approved',
        likedBy: Array.isArray(item.likedBy) ? item.likedBy : [],
        createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
        updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
      });
      imported++;
    }
    return imported;
  }

  async importWaline(payload: unknown, dryRun = true) {
    return this.serializeCommentWrite(async () => {
      const existing = await this.commentModel.find({}).exec();
      const { rows, skipped, invalid } = planWalineImport(
        payload,
        existing,
        await this.getNextCommentId(),
      );
      let imported = 0;
      if (!dryRun) {
        for (const row of rows) {
          await this.commentModel.create(row);
          imported++;
        }
      }
      return { ready: rows.length, skipped, invalid, imported };
    });
  }

  /**
   * Automatically imports historical comments from legacy Waline MongoDB database (`waline.Comment`)
   * using the same validation and deduplication as the JSON importer.
   */
  async migrateFromLegacyWaline() {
    const mongoUrl = this.dbConfig?.mongoUrl || appConfig.mongoUrl;
    const walineDbName = appConfig.walineDB || 'waline';
    if (!mongoUrl || !mongoUrl.startsWith('mongodb')) {
      return { imported: 0, skipped: 0, source: 'none' };
    }
    let client: MongoClient | null = null;
    try {
      client = new MongoClient(mongoUrl, { serverSelectionTimeoutMS: 3000 });
      await client.connect();
      const walineDb = client.db(walineDbName);
      const colNames = (await walineDb.listCollections().toArray()).map((c) => c.name);
      const targetCol = colNames.includes('Comment')
        ? 'Comment'
        : colNames.includes('comments')
          ? 'comments'
          : null;
      if (!targetCol) {
        return { imported: 0, skipped: 0, source: walineDbName };
      }
      const docs = await walineDb.collection(targetCol).find({}).sort({ insertedAt: 1 }).toArray();
      if (!docs.length) {
        return { imported: 0, skipped: 0, source: `${walineDbName}.${targetCol}` };
      }

      const Users = colNames.includes('Users')
        ? await walineDb
            .collection('Users')
            .find(
              {},
              {
                projection: { objectId: 1, display_name: 1, email: 1, url: 1 },
              },
            )
            .toArray()
        : [];
      const result = await this.importWaline({ Comment: docs, Users }, false);
      return { ...result, source: `${walineDbName}.${targetCol}` };
    } catch {
      this.logger.warn('无法完成旧 Waline 评论迁移，请检查 MongoDB 连接和数据后重试');
      throw new BadRequestException(
        '迁移未完成。检查旧数据库连接和数据后可重试，已导入的评论会跳过。',
      );
    } finally {
      if (client) {
        await client.close().catch(() => {});
      }
    }
  }
}
