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
import nodemailer from 'nodemailer';
import axios from 'axios';
import { MongoClient } from 'mongodb';
import { CommentDocument, CommentStatus } from 'src/scheme/comment.schema';
import { CommentUserDocument } from 'src/scheme/commentUser.schema';
import { CommentReactionDocument } from 'src/scheme/commentReaction.schema';
import { SettingProvider } from '../setting/setting.provider';
import { MetaProvider } from '../meta/meta.provider';
import { PipelineProvider } from '../pipeline/pipeline.provider';
import { makeSalt, encryptPassword } from 'src/utils/crypto';
import { isForceLoginCommentEnabled } from 'src/utils/walineLogin';
import { parseWalineOtherConfig } from 'src/utils/walineExtra';
import { config as appConfig } from 'src/config';
import { DATABASE_CONFIG_TOKEN, ResolvedDatabaseConfig } from 'src/database/database.module';
import {
  containsForbiddenWord,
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

export interface CommentRuntimeSetting {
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
    @Optional() private readonly pipelineProvider?: PipelineProvider,
    @Optional() @Inject(DATABASE_CONFIG_TOKEN) private readonly dbConfig?: ResolvedDatabaseConfig,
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
    const reactions = Array.isArray(raw.reactions) && raw.reactions.length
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
      webhook: String(raw.webhook || ''),
      smtpEnabled: Boolean(raw['smtp.enabled'] === true || raw['smtp.enabled'] === 'true'),
      smtpHost: String(raw['smtp.host'] || ''),
      smtpPort: Number(raw['smtp.port'] || 465),
      smtpUser: String(raw['smtp.user'] || ''),
      smtpPassword: String(raw['smtp.password'] || ''),
      authorEmail: String(raw.authorEmail || ''),
      senderName: String(raw['sender.name'] || ''),
      senderEmail: String(raw['sender.email'] || ''),
      extraClientOptions: extra,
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

  private async getNextCommentId(): Promise<number> {
    const [last] = await this.commentModel.find({}).sort({ id: -1 }).limit(1).exec();
    return last ? Number(last.id) + 1 : 1;
  }

  private async getNextCommentUserId(): Promise<number> {
    const [last] = await this.commentUserModel.find({}).sort({ id: -1 }).limit(1).exec();
    return last ? Number(last.id) + 1 : 1;
  }

  verifyAuthHeader(authHeader?: string, tokenHeader?: string): {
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
    const email = String(dto.email || '').trim().toLowerCase();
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
    const email = String(dto.email || '').trim().toLowerCase();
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

    const allApproved = await this.commentModel
      .find({ url, status: 'approved' })
      .sort({ createdAt: 1 })
      .exec();

    const roots = allApproved.filter((c) => !c.rid && !c.pid);
    const childrenByRoot = new Map<number, any[]>();
    for (const c of allApproved) {
      if (c.rid || c.pid) {
        const rootId = Number(c.rid || c.pid);
        if (!childrenByRoot.has(rootId)) {
          childrenByRoot.set(rootId, []);
        }
        childrenByRoot.get(rootId).push(c);
      }
    }

    const sortedRoots = [...roots].sort((a, b) => {
      if (Boolean(a.sticky) !== Boolean(b.sticky)) {
        return a.sticky ? -1 : 1;
      }
      if (sortBy === 'like_desc') {
        const diff = Number(b.like || 0) - Number(a.like || 0);
        if (diff !== 0) return diff;
      }
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      if (sortBy === 'insertedAt_asc') return ta - tb;
      return tb - ta;
    });

    const totalRoots = sortedRoots.length;
    const totalPages = Math.max(1, Math.ceil(totalRoots / pageSize));
    const slice = sortedRoots.slice((page - 1) * pageSize, page * pageSize);

    const data = slice.map((root) => {
      const formatted = this.formatPublicComment(root, params.visitorKey || '', cfg);
      const kids = (childrenByRoot.get(Number(root.id)) || []).map((k) => {
        const kf = this.formatPublicComment(k, params.visitorKey || '', cfg);
        const parent = allApproved.find((p) => Number(p.id) === Number(k.pid));
        return {
          ...kf,
          replyTo: parent ? parent.nick : undefined,
        };
      });
      formatted.children = kids;
      return formatted;
    });

    return {
      count: allApproved.length,
      rootCount: totalRoots,
      page,
      pageSize,
      totalPages,
      data,
    };
  }

  async getCommentCounts(urls: string[]): Promise<number[]> {
    const normalized = urls.map((u) => normalizeCommentUrl(u));
    const all = await this.commentModel.find({ status: 'approved' }).exec();
    const map = new Map<string, number>();
    for (const c of all) {
      const key = normalizeCommentUrl(c.url);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return normalized.map((u) => map.get(u) || 0);
  }

  async getRecentComments(count = 10) {
    const cfg = await this.getRuntimeSetting();
    const limit = Math.min(50, Math.max(1, Number(count) || 10));
    const items = await this.commentModel
      .find({ status: 'approved' })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    return items.map((doc) => this.formatPublicComment(doc, '', cfg));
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

    const url = normalizeCommentUrl(input.url);
    const hasForbidden = containsForbiddenWord(rawComment, cfg.forbiddenWords) ||
      containsForbiddenWord(nick, cfg.forbiddenWords);

    let status: CommentStatus = 'approved';
    if (hasForbidden) {
      status = 'spam';
    } else if (cfg.commentAudit && !meta.authUser?.isAdmin) {
      status = 'waiting';
    }

    let pid: number | undefined = input.pid ? Number(input.pid) : undefined;
    let rid: number | undefined = input.rid ? Number(input.rid) : undefined;
    let parentComment: any = null;
    if (pid) {
      parentComment = await this.commentModel.findOne({ id: pid }).exec();
      if (parentComment) {
        rid = parentComment.rid || parentComment.id;
      } else {
        pid = undefined;
        rid = undefined;
      }
    }

    const id = await this.getNextCommentId();
    const uaInfo = parseUserAgentSummary(meta.ua);
    const renderedHtml = renderCommentMarkdown(rawComment);
    const avatar = resolveCommentAvatar(mail, meta.authUser?.avatar, cfg.avatarCdn);

    const created = await this.commentModel.create({
      id,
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
      avatar,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Fire async notifications without blocking HTTP response
    this.dispatchNotifications(created, parentComment, cfg).catch((err) => {
      this.logger.warn(`Comment notification error: ${err?.message || err}`);
    });

    const visitorKey = hashVisitorIdentity(meta.ip || '', meta.ua || '', meta.authUser?.userId);
    return this.formatPublicComment(created, visitorKey, cfg);
  }

  private async dispatchNotifications(
    comment: any,
    parentComment: any,
    cfg: CommentRuntimeSetting,
  ) {
    const siteInfo = await this.metaProvider.getSiteInfo();
    const siteName = siteInfo?.siteName || 'VanBlog';
    const baseUrl = (siteInfo?.baseUrl || '').replace(/\/+$/, '');
    const pageUrl = `${baseUrl}${comment.url}`;

    // Webhook
    if (cfg.webhook) {
      try {
        await axios.post(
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
              reply: parentComment
                ? {
                    id: parentComment.id,
                    nick: parentComment.nick,
                    comment: parentComment.rawComment,
                  }
                : null,
            },
          },
          { timeout: 5000 },
        );
      } catch (err: any) {
        this.logger.warn(`Comment webhook failed: ${err?.message}`);
      }
    }

    // Pipeline hook
    if (this.pipelineProvider) {
      try {
        await this.pipelineProvider.dispatchEvent('afterComment' as any, {
          comment: {
            id: comment.id,
            url: comment.url,
            nick: comment.nick,
            content: comment.rawComment,
            status: comment.status,
          },
        });
      } catch {
        // best-effort pipeline dispatch
      }
    }

    // SMTP Email notification
    if (cfg.smtpEnabled && cfg.smtpHost && cfg.smtpUser && cfg.smtpPassword) {
      const transporter = nodemailer.createTransport({
        host: cfg.smtpHost,
        port: cfg.smtpPort,
        secure: cfg.smtpPort === 465,
        auth: {
          user: cfg.smtpUser,
          pass: cfg.smtpPassword,
        },
      });
      const fromAddr = cfg.senderEmail || cfg.smtpUser;
      const fromName = cfg.senderName || siteName;
      const from = `"${fromName}" <${fromAddr}>`;

      // Notify author if commenter is not author
      if (cfg.authorEmail && !comment.isAdmin && comment.mail !== cfg.authorEmail) {
        await transporter.sendMail({
          from,
          to: cfg.authorEmail,
          subject: `[${siteName}] 收到来自 ${comment.nick} 的新评论`,
          html: `<p><strong>${comment.nick}</strong> 在 <a href="${pageUrl}">${comment.url}</a> 发表了评论：</p><blockquote>${comment.comment}</blockquote><p><a href="${baseUrl}/admin/site/comment">前往后台管理评论</a></p>`,
        });
      }

      // Notify parent commenter on reply
      if (parentComment?.mail && parentComment.mail !== comment.mail && comment.status === 'approved') {
        await transporter.sendMail({
          from,
          to: parentComment.mail,
          subject: `[${siteName}] ${comment.nick} 回复了您的评论`,
          html: `<p><strong>${comment.nick}</strong> 回复了您在 <a href="${pageUrl}">${comment.url}</a> 的评论：</p><blockquote>${comment.comment}</blockquote><p><a href="${pageUrl}">查看完整对话</a></p>`,
        });
      }
    }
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

    const [approvedCount, waitingCount, spamCount] = await Promise.all([
      this.commentModel.countDocuments({ status: 'approved' }).exec(),
      this.commentModel.countDocuments({ status: 'waiting' }).exec(),
      this.commentModel.countDocuments({ status: 'spam' }).exec(),
    ]);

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
      data: items,
    };
  }

  async updateAdminComment(
    id: number,
    patch: { status?: CommentStatus; sticky?: boolean; rawComment?: string; nick?: string; mail?: string; link?: string },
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

    await this.commentModel.updateOne({ id: Number(id) }, update);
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
          mail: cfg.authorEmail || '',
          link: siteInfo?.baseUrl || '',
          avatar: siteInfo?.authorLogo || '',
        },
      },
    );
  }

  async deleteComment(id: number) {
    const numId = Number(id);
    await this.commentModel.deleteMany({ $or: [{ id: numId }, { pid: numId }, { rid: numId }] });
    return { deleted: true };
  }

  async batchOperate(ids: number[], action: 'approve' | 'waiting' | 'spam' | 'delete') {
    const numIds = (ids || []).map(Number).filter((n) => !Number.isNaN(n));
    if (!numIds.length) return { count: 0 };
    if (action === 'delete') {
      await this.commentModel.deleteMany({ id: { $in: numIds } });
      return { count: numIds.length };
    }
    const statusMap: Record<string, CommentStatus> = {
      approve: 'approved',
      waiting: 'waiting',
      spam: 'spam',
    };
    const status = statusMap[action];
    if (!status) throw new BadRequestException('不支持的批量操作');
    await this.commentModel.updateMany({ id: { $in: numIds } }, { status, updatedAt: new Date() });
    return { count: numIds.length };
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

  /**
   * Automatically imports historical comments from legacy Waline MongoDB database (`waline.Comment`)
   * so existing MongoDB users keep 100% of their comments when upgrading to the built-in system.
   */
  async migrateFromLegacyWaline(): Promise<{ imported: number; skipped: number; source: string }> {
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

      const existingLegacy = await this.commentModel.find({ legacyId: { $exists: true } }).exec();
      const legacyIdToNewId = new Map<string, number>();
      for (const e of existingLegacy) {
        if (e.legacyId) legacyIdToNewId.set(String(e.legacyId), Number(e.id));
      }

      let nextId = await this.getNextCommentId();
      let imported = 0;
      let skipped = 0;

      // First pass: assign IDs
      for (const wc of docs) {
        const lid = String(wc._id);
        if (!legacyIdToNewId.has(lid)) {
          legacyIdToNewId.set(lid, nextId++);
        }
      }

      for (const wc of docs) {
        const lid = String(wc._id);
        const already = existingLegacy.find((e) => String(e.legacyId) === lid);
        if (already) {
          skipped++;
          continue;
        }
        const id = legacyIdToNewId.get(lid)!;
        const pid = wc.pid ? legacyIdToNewId.get(String(wc.pid)) : undefined;
        const rid = wc.rid ? legacyIdToNewId.get(String(wc.rid)) : undefined;
        const uaInfo = parseUserAgentSummary(wc.ua);
        const rawText = String(wc.comment || '');
        const rendered = /<[a-z][\s\S]*>/i.test(rawText) ? rawText : renderCommentMarkdown(rawText);

        await this.commentModel.create({
          id,
          url: normalizeCommentUrl(wc.url || '/'),
          nick: wc.nick || '匿名',
          mail: wc.mail || '',
          link: sanitizeLinkUrl(wc.link || ''),
          ip: wc.ip || '',
          ua: wc.ua || '',
          os: uaInfo.os,
          browser: uaInfo.browser,
          comment: rendered,
          rawComment: rawText,
          status: wc.status === 'waiting' || wc.status === 'spam' ? wc.status : 'approved',
          pid,
          rid,
          sticky: Boolean(wc.sticky),
          like: Number(wc.like || 0),
          likedBy: [],
          isAdmin: wc.type === 'administrator',
          avatar: resolveCommentAvatar(wc.mail || ''),
          legacyId: lid,
          createdAt: wc.insertedAt ? new Date(wc.insertedAt) : wc.createdAt ? new Date(wc.createdAt) : new Date(),
          updatedAt: wc.updatedAt ? new Date(wc.updatedAt) : new Date(),
        });
        imported++;
      }

      if (imported > 0) {
        this.logger.log(`自动迁移历史 Waline 评论完成：导入 ${imported} 条，跳过 ${skipped} 条`);
      }
      return { imported, skipped, source: `${walineDbName}.${targetCol}` };
    } catch (err: any) {
      this.logger.warn(`迁移 Waline 评论跳过: ${err?.message || err}`);
      return { imported: 0, skipped: 0, source: walineDbName };
    } finally {
      if (client) {
        await client.close().catch(() => {});
      }
    }
  }
}
