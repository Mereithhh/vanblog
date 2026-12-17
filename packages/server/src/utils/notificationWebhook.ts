import { BadRequestException } from '@nestjs/common';
import axios from 'axios';
import { createHmac } from 'node:crypto';

export interface WebhookOptions {
  webhookProvider?: string;
  webhookKeyword?: string;
  webhookSecret?: string;
}

// Omit the key on reads. An unchanged destination can keep it without echoing it back.
export function webhookSettingsForAdmin(settings: WebhookOptions) {
  if (!settings) return settings;
  const { webhookSecret, ...visible } = settings;
  return { ...visible, webhookSecretSet: Boolean(webhookSecret) };
}

export function mergeWebhookSettings<T extends Record<string, any>>(
  saved: T,
  patch: Partial<T>,
  urlKey: string,
): T {
  const merged: Record<string, any> = { ...saved, ...patch };
  delete merged.webhookSecretSet;
  const changed = String(saved?.[urlKey] || '').trim() !== String(merged[urlKey] || '').trim();
  if (changed && patch?.webhookKeyword === undefined) delete merged.webhookKeyword;
  if (patch?.webhookSecret !== undefined) {
    merged.webhookSecret = String(patch.webhookSecret || '').trim();
  } else if (changed) {
    delete merged.webhookSecret;
  } else if (saved?.webhookSecret) {
    merged.webhookSecret = saved.webhookSecret;
  }
  return merged as T;
}

type Notification = {
  type?: string;
  event?: string;
  timestamp?: string;
  data: {
    [key: string]: unknown;
    test?: boolean;
    article?: {
      id?: number;
      title?: string;
      pathname?: string;
      hidden?: boolean;
      private?: boolean;
    };
    comment?: {
      nick?: string;
      comment?: string;
      content?: string;
      url?: string;
      status?: string;
      pageUrl?: string;
      [key: string]: any;
    };
    reply?: unknown;
  };
};

const names = {
  dingtalk: '钉钉',
  wecom: '企业微信',
  feishu: '飞书 / Lark',
  slack: 'Slack',
  discord: 'Discord',
  generic: 'Webhook',
};
type Provider = keyof typeof names;

export function webhookProvider(url: URL, preference = 'auto'): Provider {
  if (preference && preference !== 'auto') {
    if (!Object.prototype.hasOwnProperty.call(names, preference)) {
      throw new BadRequestException('请选择有效的 Webhook 格式');
    }
    return preference as Provider;
  }
  const { hostname, pathname } = url;
  if (hostname === 'oapi.dingtalk.com' && pathname.startsWith('/robot/send')) return 'dingtalk';
  if (hostname === 'qyapi.weixin.qq.com' && pathname.startsWith('/cgi-bin/webhook/send'))
    return 'wecom';
  if (
    ['open.feishu.cn', 'open.larksuite.com'].includes(hostname) &&
    pathname.startsWith('/open-apis/bot/v2/hook/')
  )
    return 'feishu';
  if (
    ['hooks.slack.com', 'hooks.slack-gov.com'].includes(hostname) &&
    pathname.startsWith('/services/')
  )
    return 'slack';
  if (
    /^(?:(?:canary|ptb)\.)?discord(?:app)?\.com$/.test(hostname) &&
    /^\/api\/(?:v\d+\/)?webhooks\//.test(pathname)
  )
    return 'discord';
  return 'generic';
}

export function isRobotWebhook(address: string, preference?: string) {
  if (!address || !URL.canParse(address)) return false;
  return preference && preference !== 'auto'
    ? preference !== 'generic' && Object.prototype.hasOwnProperty.call(names, preference)
    : webhookProvider(new URL(address)) !== 'generic';
}

// Only send text intended for the group. Never include the original event object, email or password.
function plain(value: unknown, limit = 220) {
  const text = String(value || '')
    .replace(/\s+/g, ' ')
    .replace(/</g, '＜')
    .replace(/>/g, '＞')
    .trim();
  return Array.from(text).slice(0, limit).join('');
}

function notificationText(payload: Notification, keyword: string, baseUrl?: string) {
  const { article, comment, test } = payload.data;
  const lines = [`[${keyword}] ${article ? '新文章' : '新评论'}${test ? '通知测试' : ''}`];
  if (test) return lines[0] + '\n收到这条消息，说明机器人已成功接收通知。';
  let path = '';
  if (article) {
    lines.push(plain(article.title));
    if (!article.hidden && !article.private && article.id) {
      path = '/post/' + (article.pathname || article.id);
    }
  } else if (comment) {
    const waiting = comment.status === 'waiting';
    lines.push(
      plain(comment.nick, 48) +
        (waiting ? ' 留下了一条待审核评论' : '：' + plain(comment.content || comment.comment)),
    );
    path = waiting ? '/admin/site/comment' : comment.url;
  }
  if (baseUrl && /^https?:\/\//i.test(baseUrl) && path?.startsWith('/')) {
    lines.push(baseUrl.replace(/\/+$/, '') + path);
  }
  return lines.filter(Boolean).join('\n');
}

function robotBody(
  provider: Provider,
  url: URL,
  payload: Notification,
  cfg: WebhookOptions,
  baseUrl?: string,
) {
  if (provider === 'generic') return payload;
  const keyword = provider === 'dingtalk' || provider === 'feishu' ? cfg.webhookKeyword : '';
  const text = notificationText(payload, String(keyword || '').trim() || 'VanBlog', baseUrl);
  const secret = String(cfg.webhookSecret || '').trim();
  if (provider === 'dingtalk' && secret) {
    const timestamp = String(Date.now());
    const sign = createHmac('sha256', secret)
      .update(timestamp + '\n' + secret)
      .digest('base64');
    url.searchParams.set('timestamp', timestamp);
    url.searchParams.set('sign', sign);
  }
  if (provider === 'feishu') {
    const body = { msg_type: 'text', content: { text } };
    if (!secret) return body;
    const timestamp = String(Math.floor(Date.now() / 1000));
    // Feishu uses the timestamp and secret as the HMAC key, with an empty message.
    const sign = createHmac('sha256', timestamp + '\n' + secret).digest('base64');
    return { ...body, timestamp, sign };
  }
  if (provider === 'slack')
    return { text, mrkdwn: false, unfurl_links: false, unfurl_media: false };
  if (provider === 'discord') return { content: text, allowed_mentions: { parse: [] } };
  return { msgtype: 'text', text: { content: text } };
}

function checkReceipt(provider: Provider, status: number, data: any) {
  if (provider === 'generic') return;
  if (provider === 'discord' && (status === 204 || (data?.id && !data?.code))) return;
  if (
    provider === 'slack' &&
    ((typeof data === 'string' && data.trim() === 'ok') || data?.ok === true)
  )
    return;
  const code =
    provider === 'feishu'
      ? (data?.code ?? data?.StatusCode)
      : provider === 'wecom' || provider === 'dingtalk'
        ? data?.errcode
        : undefined;
  if (code === 0 || code === '0') return;
  const label = /^-?\d{1,10}$/.test(String(code)) ? `（错误码 ${code}）` : '';
  const reason = String(data?.errmsg || data?.msg || data?.StatusMessage || '');
  let hint = '请检查机器人地址、权限和消息格式';
  if (/keyword|关键词|关键字/i.test(reason) || Number(code) === 19024) {
    hint = '请确认机器人安全设置与这里的关键词一致，默认是 VanBlog';
  } else if (/sign|timestamp|签名|加签/i.test(reason) || Number(code) === 19021) {
    hint = '请检查加签密钥和服务器时间';
  } else if (/ip\b/i.test(reason)) {
    hint = '请检查机器人的 IP 白名单';
  } else if (Number(code) === 310000) {
    hint = '请检查关键词、加签密钥和 IP 白名单';
  }
  throw new BadRequestException(`${names[provider]}未确认接收${label}，${hint}`);
}

// Never include the URL (which may carry a token) or the response body in errors.
export async function postNotificationWebhook(
  address: string,
  payload: Notification,
  cfg: WebhookOptions = {},
  baseUrl?: string,
) {
  if (!/^https?:\/\//i.test(address) || !URL.canParse(address)) {
    throw new BadRequestException('请填写并保存有效的 HTTP 或 HTTPS Webhook 地址');
  }
  const url = new URL(address);
  const provider = webhookProvider(url, cfg.webhookProvider);
  const body = robotBody(provider, url, payload, cfg, baseUrl);
  try {
    const response = await axios.post(provider === 'generic' ? address : url.href, body, {
      timeout: 5000,
      maxRedirects: 3,
      beforeRedirect(next, response) {
        if (![307, 308].includes(response.statusCode) || new URL(next.href).origin !== url.origin) {
          throw new Error('Webhook redirect refused');
        }
      },
    });
    checkReceipt(provider, response.status, response.data);
  } catch (err) {
    if (err instanceof BadRequestException) throw err;
    if (err.code === 'ERR_FR_REDIRECTION_FAILURE' || err.code === 'ERR_FR_TOO_MANY_REDIRECTS') {
      throw new BadRequestException('Webhook 重定向失败，请填写最终接收地址');
    }
    const status = err.response?.status;
    throw new BadRequestException(
      status
        ? `Webhook 返回 HTTP ${status}，请检查接收地址和权限`
        : '无法连接 Webhook，请检查地址和服务器网络',
    );
  }
}
