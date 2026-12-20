import { Body, Controller, Get, Header, NotFoundException, Post, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, sign } from 'crypto';
import type { Model } from 'mongoose';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { MetaProvider } from 'src/provider/meta/meta.provider';
import type { SettingDocument } from 'src/scheme/setting.schema';
import { isDemoSite, rejectDemoWrite } from 'src/utils/demo';

const actions = new Set([
  'polish',
  'fix_grammar',
  'expand',
  'outline',
  'concise',
  'summary',
  'tags',
  'title',
  'translate_en',
  'translate_zh',
]);
const type = 'communityIdentity' as const;

export const officialGateway = 'https://vanblog-ai.mereith.com';

export function communityHost(baseUrl: string) {
  try {
    const url = new URL(baseUrl);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return '';
    // The gateway verifies a DNS hostname. IP literals and single-label names cannot pass.
    const domain = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
    if (url.hostname.length <= 253 && domain.test(url.hostname)) return url.hostname;
  } catch {}
  return '';
}

export function communityEndpoint() {
  // Only a deliberate edit sends anything. An explicit empty value or "off" opts out.
  const raw = process.env.VANBLOG_COMMUNITY_AI_URL ?? officialGateway;
  if (!raw || isDemoSite()) return '';
  try {
    const url = new URL(raw);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return '';
    if (url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === '127.0.0.1'))
      return url.origin;
  } catch {}
  return '';
}

function identity(pem: string) {
  const privateKey = createPrivateKey(pem);
  const key = createPublicKey(privateKey)
    .export({ format: 'der', type: 'spki' })
    .subarray(-32)
    .toString('base64');
  return { privateKey, key };
}

@Controller('/api')
export class CommunityController {
  constructor(
    @InjectModel('Setting') private readonly settings: Model<SettingDocument>,
    private readonly meta: MetaProvider,
  ) {}

  private async readIdentity() {
    const doc = await this.settings.findOne({ type }).exec();
    const pem = (doc?.value as { pem?: string })?.pem;
    return pem ? identity(pem) : null;
  }

  @Get('public/community-ai/key')
  @Header('Content-Type', 'text/plain')
  @Header('Cache-Control', 'no-store')
  async publicKey() {
    const pair = communityEndpoint() && (await this.readIdentity());
    if (!pair) throw new NotFoundException();
    return pair.key;
  }

  @Post('admin/ai/community')
  @UseGuards(...AdminGuard)
  async edit(
    @Body()
    body: {
      action: string;
      content: string;
      consent: boolean;
      archiveConsent?: boolean;
      article?: string;
    },
  ) {
    rejectDemoWrite();
    const endpoint = communityEndpoint();
    if (!endpoint) throw new NotFoundException();
    const fail = (code: string) => ({ statusCode: 400, data: { code } });
    const adoption =
      body?.action === 'adopt' &&
      typeof body.content === 'string' &&
      /^[a-f0-9]{32}$/.test(body.content);
    if (
      body?.consent !== true ||
      (!adoption && !actions.has(body.action)) ||
      typeof body.content !== 'string' ||
      !body.content.trim() ||
      Buffer.byteLength(body.content) > 12000
    )
      return fail('invalid');
    const archive = body.archiveConsent === true;
    if (
      archive
        ? adoption ||
          typeof body.article !== 'string' ||
          !body.article.trim() ||
          Buffer.byteLength(body.article) > 65536
        : body.article !== undefined
    )
      return fail('invalid');
    const site = await this.meta.getSiteInfo();
    const host = communityHost(site?.baseUrl);
    if (!host) return fail('origin');
    let pair = await this.readIdentity();
    if (!pair) {
      if (adoption) return fail('invalid');
      const pem = generateKeyPairSync('ed25519')
        .privateKey.export({ format: 'pem', type: 'pkcs8' })
        .toString();
      try {
        await this.settings.create({ type, value: { pem } });
      } catch (e) {
        // Another worker may have created this unique setting first.
        if (!(await this.readIdentity())) throw e;
      }
      pair = await this.readIdentity();
    }
    if (!pair) return fail('offline');
    const nonce = randomBytes(16).toString('hex');
    const raw = JSON.stringify({
      host,
      key: pair.key,
      nonce,
      at: Math.floor(Date.now() / 1000),
      action: body.action,
      content: body.content,
      ...(archive ? { archiveConsent: true, article: body.article } : {}),
    });
    try {
      const res = await fetch(endpoint + '/v1/edit', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(55000),
        headers: {
          'Content-Type': 'application/json',
          'X-Signature': sign(null, Buffer.from(raw), pair.privateKey).toString('base64'),
        },
        body: raw,
      });
      const data = (await res.json()) as any;
      if (adoption && res.ok) return { statusCode: 200 };
      if (!res.ok || data.trace !== nonce || typeof data.result !== 'string' || !data.result.trim())
        return fail(
          [
            'archive_disabled',
            'origin',
            'quota',
            'budget',
            'slow',
            'rate',
            'length',
            'blocked',
          ].includes(data.code)
            ? data.code
            : 'offline',
        );
      return {
        statusCode: 200,
        data: { result: data.result, remaining: data.remaining, trace: nonce },
      };
    } catch {
      return fail('offline');
    }
  }
}
