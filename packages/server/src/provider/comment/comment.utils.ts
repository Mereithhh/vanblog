import * as crypto from 'node:crypto';
import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({
  html: false, // Escapes all raw HTML tags automatically to prevent XSS
  breaks: true,
  linkify: true,
  typographer: false,
});

// Strict link scheme allowlist: block javascript:, vbscript:, data: URIs
md.validateLink = (url: string) => {
  const trimmed = String(url || '').trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('mailto:')) {
    return true;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return true;
  }
  return false;
};

const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx].attrSet('target', '_blank');
  tokens[idx].attrSet('rel', 'noopener noreferrer nofollow');
  return defaultLinkOpen(tokens, idx, options, env, self);
};

export function normalizeCommentUrl(raw?: string): string {
  const str = String(raw || '/').trim();
  if (!str) return '/';
  let cleaned = str.split('#')[0].split('?')[0];
  if (!cleaned.startsWith('/')) {
    cleaned = '/' + cleaned;
  }
  if (cleaned.length > 1 && cleaned.endsWith('/')) {
    cleaned = cleaned.slice(0, -1);
  }
  return cleaned;
}

export const escapeCommentHtml = md.utils.escapeHtml;

export function renderCommentMarkdown(raw: string): string {
  const source = String(raw || '');
  return md.render(source);
}

export function resolveCommentAvatar(mail?: string, customAvatar?: string, cdnBase?: string): string {
  if (customAvatar && /^https?:\/\//i.test(customAvatar)) {
    return customAvatar;
  }
  const normalized = String(mail || '').trim().toLowerCase();
  const qqMatch = normalized.match(/^(\d{5,12})@qq\.com$/);
  if (qqMatch) {
    return `https://q1.qlogo.cn/g?b=qq&nk=${qqMatch[1]}&s=100`;
  }
  const hash = crypto.createHash('md5').update(normalized || 'anonymous').digest('hex');
  const base = (cdnBase || 'https://cravatar.cn/avatar').replace(/\/+$/, '');
  return `${base}/${hash}?d=mp&s=96`;
}

export function parseUserAgentSummary(ua?: string): { os: string; browser: string } {
  const s = String(ua || '');
  let os = '';
  if (/windows/i.test(s)) os = 'Windows';
  else if (/iphone|ipad|ipod/i.test(s)) os = 'iOS';
  else if (/mac os x|macintosh/i.test(s)) os = 'macOS';
  else if (/android/i.test(s)) os = 'Android';
  else if (/linux/i.test(s)) os = 'Linux';

  let browser = '';
  if (/edg\//i.test(s)) browser = 'Edge';
  else if (/chrome\//i.test(s) && !/chromium/i.test(s)) browser = 'Chrome';
  else if (/firefox\//i.test(s)) browser = 'Firefox';
  else if (/safari\//i.test(s) && !/chrome/i.test(s)) browser = 'Safari';
  else if (/curl\//i.test(s)) browser = 'curl';

  return { os, browser };
}

export function sanitizeLinkUrl(raw?: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return `https://${s}`;
  return '';
}

export function hashVisitorIdentity(ip: string, ua: string, userId?: number): string {
  if (userId) return `u:${userId}`;
  return 'v:' + crypto.createHash('sha256').update(`${ip || 'local'}|${ua || ''}`).digest('hex').slice(0, 16);
}

export function containsForbiddenWord(text: string, forbiddenWords?: string[] | string): boolean {
  if (!forbiddenWords) return false;
  const list = Array.isArray(forbiddenWords)
    ? forbiddenWords
    : String(forbiddenWords)
        .split(/[\n,，]/)
        .map((w) => w.trim())
        .filter(Boolean);
  if (!list.length) return false;
  const lower = String(text || '').toLowerCase();
  return list.some((word) => word && lower.includes(word.toLowerCase()));
}
