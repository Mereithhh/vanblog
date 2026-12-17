import axios from 'axios';
import nodemailer from 'nodemailer';
import { config } from 'src/config';
import { ArticleController } from 'src/controller/admin/article/article.controller';
import { DraftController } from 'src/controller/admin/draft/draft.controller';
import { AdminCommentController } from 'src/controller/comment/admin.comment.controller';
import { AdminPluginController } from 'src/controller/plugin/plugin.controller';
import { createSqliteConnection } from 'src/database/sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from 'src/database/sqlite/mappings';
import { createSqliteModel } from 'src/database/sqlite/model-adapter';
import { PluginProvider } from '../plugin/plugin.provider';
import { SettingProvider } from '../setting/setting.provider';
import { CommentProvider } from './comment.provider';
import { sendCommentMail } from './comment.notifications';

const pluginId = 'vanblog-webhook-notifier';
const webhookUrl = 'https://example.test/plugin';
const webhook = 'https://example.test/comments';
const authorEmail = 'owner@example.test';
const visitor = { url: '/post/1', nick: 'Reader', mail: 'reader@example.test', comment: 'Hello' };
const flushHooks = () => new Promise<void>((resolve) => setImmediate(resolve));

describe('Notification delivery (#623)', () => {
  let conn: ReturnType<typeof createSqliteConnection>;
  let comments: CommentProvider;
  let plugins: PluginProvider;
  let settings: SettingProvider;
  let post: jest.SpyInstance;
  const sendMail = jest.fn();
  const pipeline = { dispatchEvent: jest.fn().mockResolvedValue([]) };
  const demo = config.demo;

  beforeEach(async () => {
    conn = createSqliteConnection(':memory:');
    const model = (name: string) =>
      createSqliteModel(
        conn.db,
        SQLITE_TABLE_MAPPINGS.find((m) => m.name === name)!,
      );
    const categories = model('Category');
    await categories.create({ id: 1, name: 'locked', private: true });
    plugins = new PluginProvider(model('Plugin'), undefined, categories);
    settings = new SettingProvider(model('Setting'), null, null);
    comments = new CommentProvider(
      model('Comment'),
      model('CommentUser'),
      model('CommentReaction'),
      settings,
      { getSiteInfo: async () => ({ siteName: 'Test', baseUrl: 'https://example.test' }) } as any,
      null,
      model('Article'),
      pipeline as any,
      undefined,
      plugins,
    );
    post = jest.spyOn(axios, 'post').mockResolvedValue({ status: 200 });
    sendMail.mockReset().mockResolvedValue({ accepted: [authorEmail] });
    jest.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail } as any);
    await settings.updateWalineSetting({
      ipQps: 0,
      authorEmail,
      webhook,
      'smtp.enabled': true,
      'smtp.host': ' smtp.example.test ',
      'smtp.port': 587,
      'smtp.user': 'sender@example.test',
      'smtp.password': 'local',
    } as any);
    await plugins.updatePlugin(pluginId, { enabled: true, config: { webhookUrl } });
  });

  afterEach(() => {
    config.demo = demo;
    conn.sqlite.close();
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('notifies on a guest comment even with the owner address, independently of a stalled pipeline', async () => {
    pipeline.dispatchEvent.mockReturnValueOnce(new Promise(() => {}));
    const input = { ...visitor, mail: authorEmail, nick: '<b>Reader</b>' };
    await comments.createComment(input, {});
    await flushHooks();
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenCalledWith(
      webhook,
      expect.objectContaining({ type: 'new_comment' }),
      expect.anything(),
    );
    const payload = post.mock.calls.find(([url]) => url === webhookUrl)[1];
    expect(payload).toMatchObject({
      event: 'afterComment',
      data: { comment: { id: 1, content: 'Hello' } },
    });
    expect(payload.data.comment).not.toHaveProperty('mail');
    expect(pipeline.dispatchEvent).toHaveBeenCalledWith('afterComment', payload.data);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: authorEmail, html: expect.stringContaining('&lt;b&gt;') }),
    );
    await expect(comments.createComment(input, {})).rejects.toThrow(/已经发过/);
    await flushHooks();
    expect(post).toHaveBeenCalledTimes(2);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['dingtalk', 1],
    ['generic', 2],
  ] as const)('handles a shared %s destination without dropping email or custom events', async (webhookProvider, count) => {
    post.mockResolvedValue({ status: 200, data: { errcode: 0 } });
    await settings.updateWalineSetting({ webhookProvider } as any);
    await plugins.updatePlugin(pluginId, { config: { webhookUrl: webhook, webhookProvider } });
    await comments.createComment(visitor, {});
    await flushHooks();
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledTimes(count);
    if (webhookProvider === 'generic') {
      expect(post.mock.calls.map(([, body]) => body.type || body.event).sort()).toEqual(['afterComment', 'new_comment']);
    } else {
      expect(post.mock.calls[0][1].text.content).toContain('Hello');
    }
  });

  it('keeps reply delivery independent of author mail and does not notify admins of their own comments', async () => {
    const root = await comments.createComment(visitor, {});
    await flushHooks();
    sendMail.mockClear().mockRejectedValueOnce({ code: 'EAUTH' });
    await comments.createComment(
      { ...visitor, mail: 'other@example.test', pid: root.id, comment: 'Reply' },
      {},
    );
    await flushHooks();
    expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual([authorEmail, visitor.mail]);
    sendMail.mockClear();
    await comments.createComment(
      { ...visitor, comment: 'Admin', mail: '' },
      { authUser: { isAdmin: true, userId: 0 } },
    );
    await flushHooks();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('sends only the selected test to the saved destination and reports safe delivery errors', async () => {
    const controller = new AdminCommentController(comments, settings);
    await controller.testNotification({ channel: 'smtp' });
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: 'smtp.example.test', secure: false }),
    );
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: authorEmail }));
    expect(post).not.toHaveBeenCalled();
    await controller.testNotification({ channel: 'webhook' });
    expect(post.mock.calls[0][0]).toBe(webhook);
    expect(post.mock.calls[0][1]).toMatchObject({ type: 'new_comment', data: { test: true } });
    expect(pipeline.dispatchEvent).not.toHaveBeenCalled();
    sendMail.mockRejectedValueOnce({ code: 'EAUTH', message: 'private' });
    await expect(comments.testNotification('smtp')).rejects.toThrow(
      'SMTP 认证失败，请检查用户名和授权码',
    );
    post.mockRejectedValueOnce({ response: { status: 403 }, message: 'private' });
    await expect(comments.testNotification('webhook')).rejects.toThrow(
      'Webhook 返回 HTTP 403，请检查接收地址和权限',
    );
    await settings.updateWalineSetting({ 'smtp.enabled': false, webhook: '' } as any);
    await expect(comments.testNotification('smtp')).rejects.toThrow(/启用/);
    await expect(comments.testNotification('webhook')).rejects.toThrow(/地址/);
    await expect(comments.testNotification('other' as any)).rejects.toThrow(/请选择/);
    expect(post).toHaveBeenCalledTimes(2);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it('reads nested SMTP credentials and gives an explicit flat toggle priority', async () => {
    const legacy = {
      smtp: {
        enabled: true,
        port: 465,
        host: 'smtp.example.test',
        user: 'user',
        password: 'local',
      },
      sender: { name: 'Blog', email: 'sender@example.test' },
      authorEmail,
    };
    const cfg = settings.toPlainWalineSetting(legacy);
    expect(
      settings.toPlainWalineSetting({ ...legacy, 'smtp.enabled': false })['smtp.enabled'],
    ).toBe(false);
    await settings.updateWalineSetting(cfg);
    await comments.testNotification('smtp');
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        secure: true,
        port: 465,
        auth: { user: 'user', pass: 'local' },
      }),
    );
    expect(sendMail.mock.calls[0][0].from).toEqual({
      name: 'Blog',
      address: 'sender@example.test',
    });
  });

  it('runs a test only for the requested plugin and never treats a skipped webhook as sent', async () => {
    const controller = new AdminPluginController(plugins);
    await plugins.updatePlugin('vanblog-sitemap-ping', {
      enabled: true,
      config: { siteHost: 'example.test', indexNowKey: 'key' },
    });
    await controller.testHook(pluginId, {});
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0]).toBe(webhookUrl);
    const slots = await plugins.getPublicFrontendSlots();
    expect(JSON.stringify(slots)).not.toContain(webhookUrl);
    const visibleConfig = slots.activePlugins.find((p) => p.pluginId === pluginId).config;
    expect(visibleConfig).not.toHaveProperty('webhookUrl');
    await plugins.updatePlugin(pluginId, { config: visibleConfig });
    expect((await plugins.getPlugin(pluginId)).config.webhookUrl).toBe(webhookUrl);
    await plugins.updatePlugin(pluginId, { config: { notifyOnArticle: false } });
    await controller.testHook(pluginId, {});
    expect(post.mock.calls[1][1]).toMatchObject({ event: 'afterComment', data: { test: true } });
    post.mockRejectedValueOnce({ response: { status: 502 } });
    await expect(controller.testHook(pluginId, {})).rejects.toThrow(/HTTP 502/);
    await plugins.updatePlugin(pluginId, { config: { notifyOnComment: false } });
    await expect(controller.testHook(pluginId, {})).rejects.toThrow(/通知事件/);
    await plugins.updatePlugin(pluginId, { enabled: false });
    await expect(controller.testHook(pluginId, {})).rejects.toThrow(/启用/);
    expect(post).toHaveBeenCalledTimes(3);
  });

  it('sends exactly one metadata-only event for each direct and draft publication', async () => {
    const article = { id: 1, title: 'Test', private: true, password: 'private', content: 'secret' };
    const isr = { activeAll: jest.fn() } as any;
    const direct = new ArticleController(
      { create: async () => article } as any,
      isr,
      pipeline as any,
      null,
      plugins,
    );
    const drafts = new DraftController(
      { publish: async () => ({ ...article, id: 2 }) } as any,
      isr,
      pipeline as any,
      plugins,
    );
    await direct.create({}, article as any);
    await drafts.publish(5, {});
    await flushHooks();
    expect(post.mock.calls.map(([, body]) => body.data.article)).toEqual([
      { id: 1, title: 'Test', private: true },
      { id: 2, title: 'Test', private: true },
    ]);
    expect(
      post.mock.calls.every(
        ([url, body]) => url === webhookUrl && body.event === 'afterCreateArticle',
      ),
    ).toBe(true);
    expect(article.content).toBe('secret');
  });

  it('accepts named owner addresses, deduplicates, and refuses extra visitor recipients', async () => {
    await settings.updateWalineSetting({
      authorEmail: '"Owner, A" <owner@example.test>, B <b@example.test>, OWNER@example.test',
    } as any);
    await comments.testNotification('smtp');
    expect(sendMail.mock.calls[0][0].bcc).toEqual([authorEmail, 'b@example.test']);
    expect(sendMail.mock.calls[0][0]).not.toHaveProperty('to');
    sendMail.mockResolvedValueOnce({ rejected: [authorEmail] });
    await expect(comments.testNotification('smtp')).rejects.toThrow(/部分通知邮箱/);
    await expect(
      sendCommentMail(await comments.getRuntimeSetting(), 'Site', {
        to: 'a@example.test,b@example.test',
        reply: true,
        subject: 'Hi',
        html: 'Hi',
      }),
    ).rejects.toThrow(/邮箱/);
    await settings.updateWalineSetting({
      authorEmail: 'a@example.test\r\nBcc: b@example.test',
    } as any);
    await expect(comments.testNotification('smtp')).rejects.toThrow(/邮箱/);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it('silences spam and prevents visitor and owner replies to hidden threads', async () => {
    await settings.updateWalineSetting({ forbiddenWords: ['spam'] } as any);
    const spam = await comments.createComment({ ...visitor, comment: 'spam' }, {});
    await flushHooks();
    expect(spam.status).toBe('spam');
    expect(sendMail).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
    expect(pipeline.dispatchEvent).not.toHaveBeenCalled();
    await expect(comments.replyAsAdmin(spam.id, 'no', {})).rejects.toThrow(/尚未公开/);
    const root = await comments.createComment(visitor, {});
    const child = await comments.createComment({ ...visitor, pid: root.id, comment: 'ok' }, {});
    await comments.updateAdminComment(root.id, { status: 'waiting' });
    await expect(comments.createComment({ ...visitor, pid: child.id }, {})).rejects.toThrow(
      /尚未公开/,
    );
    await flushHooks();
  });

  it.each(['single', 'batch', 'concurrent'])(
    'notifies just the parent once upon %s approval',
    async (mode) => {
      const root = await comments.createComment(visitor, {});
      await settings.updateWalineSetting({ commentAudit: true } as any);
      const reply = await comments.createComment(
        {
          ...visitor,
          mail: 'other@example.test',
          pid: root.id,
          comment: 'Waiting',
        },
        {},
      );
      await flushHooks();
      expect(reply.status).toBe('waiting');
      expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual([authorEmail, authorEmail]);
      expect(post).toHaveBeenCalledTimes(4);
      const single = () => comments.updateAdminComment(reply.id, { status: 'approved' });
      const batch = () => comments.batchOperate([reply.id, reply.id], 'approve');
      if (mode === 'concurrent') await Promise.all([single(), batch()]);
      else if (mode === 'single') await single();
      else await batch();
      await flushHooks();
      expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual([
        authorEmail,
        authorEmail,
        visitor.mail,
      ]);
      await comments.batchOperate([reply.id], 'waiting');
      await batch();
      await flushHooks();
      expect(sendMail).toHaveBeenCalledTimes(3);
      expect(post).toHaveBeenCalledTimes(4);
      expect(pipeline.dispatchEvent).toHaveBeenCalledTimes(2);
    },
  );

  it('keeps an approved reply hidden and pending until the parent is public', async () => {
    const root = await comments.createComment(visitor, {});
    await settings.updateWalineSetting({ commentAudit: true } as any);
    const child = await comments.createComment(
      {
        ...visitor,
        pid: root.id,
        comment: 'Later',
        mail: 'new@example.test',
      },
      {},
    );
    await flushHooks();
    sendMail.mockClear();
    await comments.updateAdminComment(root.id, { status: 'waiting' });
    await comments.batchOperate([child.id], 'approve');
    await flushHooks();
    expect(sendMail).not.toHaveBeenCalled();
    expect(await comments.getCommentCounts([visitor.url])).toEqual([0]);
    expect(await comments.getRecentComments()).toEqual([]);
    expect((await comments.listAdminComments({})).data.every((c) => !c.canReply)).toBe(true);
    await comments.updateAdminComment(root.id, { status: 'approved' });
    await flushHooks();
    expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual([visitor.mail]);
    expect(await comments.getCommentCounts([visitor.url])).toEqual([2]);
  });

  it('does not send old mail after enabling SMTP again', async () => {
    const root = await comments.createComment(visitor, {});
    await settings.updateWalineSetting({ commentAudit: true, 'smtp.enabled': false } as any);
    const add = (comment: string) =>
      comments.createComment({ ...visitor, pid: root.id, mail: 'other@example.test', comment }, {});
    const first = await add('First');
    await comments.batchOperate([first.id], 'approve');
    await flushHooks();
    await settings.updateWalineSetting({ 'smtp.enabled': true } as any);
    const second = await add('Second');
    await comments.batchOperate([second.id], 'approve');
    await flushHooks();
    const replies = sendMail.mock.calls.filter(([mail]) => mail.to === visitor.mail);
    expect(replies).toHaveLength(1);
    expect(replies[0][0].html).toContain('Second');
  });

  it('does not replay mail for previously published legacy replies', async () => {
    await comments.importComments([
      { ...visitor, id: 90, status: 'approved' },
      { ...visitor, id: 91, pid: 90, rid: 90, mail: 'legacy@example.test', status: 'approved' },
      { ...visitor, id: 92, pid: 90, rid: 90, mail: 'legacy2@example.test', status: 'waiting' },
    ]);
    await comments.batchOperate([91], 'waiting');
    await comments.batchOperate([92, 91], 'approve');
    await flushHooks();
    expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual([visitor.mail]);
  });

  it('deletes four levels of replies without touching a sibling or an unrelated thread', async () => {
    const add = (comment: string, pid?: number) =>
      comments.createComment({ ...visitor, pid, comment }, {});
    const root = await add('root');
    const child = await add('child', root.id);
    const next = await add('next', child.id);
    await add('leaf', next.id);
    const sibling = await add('sibling', root.id);
    const other = await add('other');
    await comments.deleteComment(child.id);
    expect((await comments.exportAllComments()).map(({ id }) => id)).toEqual([
      root.id,
      sibling.id,
      other.id,
    ]);
    expect(await comments.batchOperate([true, 0, -1] as any, 'delete')).toEqual({ count: 0 });
    expect(await comments.batchOperate([root.id, root.id], 'delete')).toEqual({ count: 2 });
    expect(await comments.getCommentCounts([visitor.url])).toEqual([1]);
    expect((await comments.getRecentComments()).map(({ id }) => id)).toEqual([other.id]);
    await flushHooks();
  });

  it('pings the public article URL only and omits IndexNow credentials from public config', async () => {
    const endpointUrl = 'https://example.test/private-endpoint';
    await plugins.updatePlugin('vanblog-sitemap-ping', {
      enabled: true,
      config: { siteHost: 'example.test', indexNowKey: 'private-key', endpointUrl },
    });
    const slots = JSON.stringify(await plugins.getPublicFrontendSlots());
    expect(slots).not.toContain('private-key');
    expect(slots).not.toContain(endpointUrl);
    for (const article of [
      { id: 1, pathname: 'custom' },
      { id: 2 },
      { id: 3, hidden: true },
      { id: 4, deleted: true },
      { id: 5, private: true },
      { id: 6, category: 'locked' },
      {},
    ]) {
      await plugins.runHook('afterUpdateArticle', { article });
    }
    expect(post.mock.calls.map(([, data]) => data.urlList)).toEqual([
      ['https://example.test/post/custom'],
      ['https://example.test/post/2'],
    ]);
  });

  it.each([true, 'true', '1'])('blocks outgoing tests on the public demo (%s)', async (value) => {
    config.demo = value;
    const controller = new AdminCommentController(comments, settings);
    await expect(controller.updateSetting({})).rejects.toMatchObject({ status: 403 });
    expect((await controller.getSetting()).data).not.toHaveProperty('smtp.password');
    const adminPlugins = new AdminPluginController(plugins);
    await expect(adminPlugins.update(pluginId, { enabled: false })).rejects.toMatchObject({
      status: 403,
    });
    expect(JSON.stringify(await adminPlugins.list())).not.toContain(webhookUrl);
    await expect(controller.testNotification({ channel: 'smtp' })).rejects.toThrow(/演示站/);
    await expect(new AdminPluginController(plugins).testHook(pluginId, {})).rejects.toThrow(
      /演示站/,
    );
    expect(post).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });
});
