import { createHmac } from 'node:crypto';
import axios from 'axios';
import {
  mergeWebhookSettings,
  postNotificationWebhook,
  webhookSettingsForAdmin,
} from './notificationWebhook';

describe('Notification robots (#625)', () => {
  const comment = {
    type: 'new_comment',
    data: {
      comment: {
        nick: 'Reader',
        comment: 'Hello',
        url: '/post/1',
        mail: 'private@example.test',
      },
    },
  };
  const article = {
    event: 'afterCreateArticle',
    data: { article: { id: 5, title: 'New post', pathname: 'new' } },
  };
  const ding = 'https://oapi.dingtalk.com/robot/send?access_token=local';
  const wecom = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=local';
  const feishu = 'https://open.feishu.cn/open-apis/bot/v2/hook/local';
  const lark = 'https://open.larksuite.com/open-apis/bot/v2/hook/local';
  const slack = 'https://hooks.slack.com/services/local';
  const discord = 'https://discord.com/api/webhooks/123/local';
  const site = 'https://example.test/';
  let post: jest.SpyInstance;

  it.each(['webhook', 'webhookUrl'])(
    'never echoes or transfers the saved key when editing %s',
    (field) => {
      const saved: Record<string, unknown> & { webhookSecret: string } = {
        [field]: ding,
        webhookSecret: 'saved-key',
        webhookKeyword: 'BlogNews',
      };
      const visible = webhookSettingsForAdmin(saved);
      expect(visible).toMatchObject({ [field]: ding, webhookSecretSet: true });
      expect(visible).not.toHaveProperty('webhookSecret');
      expect(mergeWebhookSettings(saved, { ...visible }, field)).toEqual(saved);
      expect(mergeWebhookSettings(saved, { [field]: feishu }, field)).toEqual({ [field]: feishu });
      expect(mergeWebhookSettings(saved, { webhookSecret: '' }, field).webhookSecret).toBe('');
      expect(
        mergeWebhookSettings(saved, { [field]: feishu, webhookSecret: ' new-key ' }, field)
          .webhookSecret,
      ).toBe('new-key');
    },
  );

  beforeEach(() => {
    post = jest.spyOn(axios, 'post');
    jest.spyOn(Date, 'now').mockReturnValue(1700000000456);
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [
      ding,
      { errcode: 0 },
      { msgtype: 'text', text: { content: expect.stringContaining('Hello') } },
    ],
    [
      wecom,
      { errcode: 0 },
      { msgtype: 'text', text: { content: expect.stringContaining('Hello') } },
    ],
    [
      feishu,
      { code: 0 },
      { msg_type: 'text', content: { text: expect.stringContaining('Hello') } },
    ],
    [
      lark,
      { StatusCode: 0 },
      { msg_type: 'text', content: { text: expect.stringContaining('Hello') } },
    ],
    [slack, 'ok', { text: expect.stringContaining('Hello'), mrkdwn: false }],
    [discord, null, { content: expect.stringContaining('Hello'), allowed_mentions: { parse: [] } }],
  ] as const)('detects %s and confirms the expected receipt', async (url, receipt, expected) => {
    post.mockResolvedValue({ status: receipt ? 200 : 204, data: receipt });
    await postNotificationWebhook(url, comment, {}, site);
    const body = post.mock.calls[0][1];
    expect(body).toMatchObject(expected);
    expect(JSON.stringify(body)).toContain('https://example.test/post/1');
    expect(JSON.stringify(body)).not.toContain('private@example.test');
  });

  it('signs DingTalk with milliseconds and replaces stale query parameters', async () => {
    post.mockResolvedValue({ status: 200, data: { errcode: '0' } });
    await postNotificationWebhook(
      ding + '&timestamp=old&sign=old',
      article,
      {
        webhookSecret: 'test-secret',
        webhookKeyword: 'Notify',
      },
      site,
    );
    const [address, body] = post.mock.calls[0];
    const query = new URL(address).searchParams;
    expect(query.get('access_token')).toEqual('local');
    expect(query.getAll('timestamp')).toEqual(['1700000000456']);
    expect(query.getAll('sign')).toEqual([
      createHmac('sha256', 'test-secret').update('1700000000456\ntest-secret').digest('base64'),
    ]);
    expect(body.text.content).toContain('[Notify]');
    expect(body.text.content).toContain('https://example.test/post/new');
  });

  it('signs Lark with seconds and does not forward pending text or an email', async () => {
    post.mockResolvedValue({ status: 200, data: { code: 0 } });
    await postNotificationWebhook(
      lark,
      { data: { comment: { ...comment.data.comment, status: 'waiting' } } },
      { webhookSecret: 'local-key' },
      site,
    );
    const [, body] = post.mock.calls[0];
    expect(body.timestamp).toBe('1700000000');
    expect(body.sign).toBe(createHmac('sha256', '1700000000\nlocal-key').digest('base64'));
    expect(body.content.text).toContain('[VanBlog]');
    expect(body.content.text).toContain('待审核');
    expect(JSON.stringify(body)).not.toMatch(/private@example|Hello|local-key/);
  });

  it.each([
    [ding, { errcode: 310000, errmsg: 'keywords not in content, private-token' }, /310000.*关键词/],
    [wecom, { errcode: 93000 }, /93000/],
    [feishu, { code: 19021, StatusCode: 0 }, /加签/],
    [slack, { ok: false, errcode: 0 }, /Slack/],
    [discord, { code: 50035 }, /Discord/],
    [ding, '<html>private-token</html>', /钉钉/],
  ] as const)(
    'rejects HTTP 200 errors from %s without echoing responses',
    async (url, data, expected) => {
      post.mockResolvedValue({ status: 200, data });
      const request = postNotificationWebhook(url, comment);
      await expect(request).rejects.toThrow(expected);
      await expect(request).rejects.not.toThrow(/private-token|https:/);
    },
  );

  it.each([
    'https://oapi.dingtalk.com.example.test/robot/send',
    'https://example.test/path?url=hooks.slack.com/services/',
    'https://discord.com/other',
  ])('keeps custom JSON intact for %s', async (address) => {
    post.mockResolvedValue({ status: 200, data: { code: 201 } });
    await postNotificationWebhook(address, comment);
    expect(post.mock.calls[0][1]).toEqual(comment);
  });

  it('honors manual overrides for a proxy and supports forcing generic JSON', async () => {
    post.mockResolvedValue({ status: 200, data: 'ok' });
    await postNotificationWebhook('https://example.test/bot', article, {
      webhookProvider: 'slack',
      webhookKeyword: 'old-keyword',
    });
    expect(post.mock.calls[0][1].text).not.toContain('old-keyword');
    await postNotificationWebhook(ding, article, { webhookProvider: 'generic' });
    expect(post.mock.calls[1][1]).toEqual(article);
  });
});
