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
    plugins = new PluginProvider(model('Plugin'));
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

  it('blocks outgoing tests on the public demo', async () => {
    config.demo = 'true';
    const controller = new AdminCommentController(comments, settings);
    await expect(controller.testNotification({ channel: 'smtp' })).rejects.toThrow(/演示站/);
    await expect(new AdminPluginController(plugins).testHook(pluginId, {})).rejects.toThrow(
      /演示站/,
    );
    expect(post).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });
});
