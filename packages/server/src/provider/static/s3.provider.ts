import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { StaticType } from 'src/types/setting.dto';
import { fallbackTypeFromName, safeImageSize } from 'src/utils/imageMeta';
import { formatBytes } from 'src/utils/size';
import { ImgMeta } from 'src/types/img';

export interface S3Config {
  endpoint: string;
  region?: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl?: string;
  pathPrefix?: string;
  forcePathStyle?: boolean;
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function encodeS3Key(key: string): string {
  return key
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function guessContentType(fileName: string): string {
  const ext = String(fileName.split('.').pop() || '').toLowerCase();
  const map: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    mp4: 'video/mp4',
    webm: 'video/webm',
    pdf: 'application/pdf',
    zip: 'application/zip',
  };
  return map[ext] || 'application/octet-stream';
}

/**
 * Zero-dependency S3 SigV4 storage provider supporting AWS S3, Cloudflare R2,
 * MinIO, RustFS, Aliyun OSS (S3 endpoint), and Backblaze B2.
 */
@Injectable()
export class S3Provider {
  private readonly logger = new Logger(S3Provider.name);

  private buildObjectUrl(cfg: S3Config, objectKey: string): { requestUrl: URL; publicUrl: string } {
    const endpoint = String(cfg.endpoint || '').trim().replace(/\/+$/, '');
    const bucket = String(cfg.bucket || '').trim();
    const encodedKey = encodeS3Key(objectKey.replace(/^\/+/, ''));
    const forcePathStyle = cfg.forcePathStyle !== false;

    const epUrl = new URL(endpoint);
    let requestUrl: URL;
    if (forcePathStyle) {
      requestUrl = new URL(`${epUrl.origin}/${bucket}/${encodedKey}`);
    } else {
      requestUrl = new URL(`${epUrl.protocol}//${bucket}.${epUrl.host}/${encodedKey}`);
    }

    const publicBase = String(cfg.publicBaseUrl || '').trim().replace(/\/+$/, '');
    const publicUrl = publicBase
      ? `${publicBase}/${encodedKey}`
      : requestUrl.toString();

    return { requestUrl, publicUrl };
  }

  private signHeaders(
    cfg: S3Config,
    method: string,
    url: URL,
    payloadHash: string,
    extraHeaders: Record<string, string> = {},
  ): Record<string, string> {
    const region = (cfg.region || 'auto').trim();
    const service = 's3';
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);

    const headers: Record<string, string> = {
      host: url.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      ...extraHeaders,
    };

    const sortedKeys = Object.keys(headers)
      .map((k) => k.toLowerCase())
      .sort();
    const lowerHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(headers)) {
      lowerHeaders[k.toLowerCase()] = String(v).trim();
    }

    const canonicalHeaders = sortedKeys.map((k) => `${k}:${lowerHeaders[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');
    const canonicalRequest = [
      method.toUpperCase(),
      url.pathname,
      url.searchParams.toString(),
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, region);
    const kService = hmacSha256(kRegion, service);
    const kSigning = hmacSha256(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    headers.Authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
    return headers;
  }

  buildObjectKey(cfg: S3Config, fileName: string, type: StaticType): string {
    const prefix = String(cfg.pathPrefix || 'vanblog')
      .trim()
      .replace(/^\/+|\/+$/g, '');
    return [prefix, type, fileName].filter(Boolean).join('/');
  }

  async saveFile(cfg: S3Config, fileName: string, buffer: Buffer, type: StaticType) {
    const objectKey = this.buildObjectKey(cfg, fileName, type);
    const { requestUrl, publicUrl } = this.buildObjectUrl(cfg, objectKey);
    const contentType = guessContentType(fileName);
    const payloadHash = sha256Hex(buffer);
    const headers = this.signHeaders(cfg, 'PUT', requestUrl, payloadHash, {
      'content-type': contentType,
      'content-length': String(buffer.byteLength),
    });

    const res = await fetch(requestUrl.toString(), {
      method: 'PUT',
      headers,
      body: new Uint8Array(buffer),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`S3 上传失败 (${res.status}): ${body.slice(0, 200)}`);
    }

    const imgInfo =
      type === 'img'
        ? safeImageSize(buffer, fallbackTypeFromName(fileName))
        : { type: fallbackTypeFromName(fileName) };
    const meta: ImgMeta = { ...imgInfo, size: formatBytes(buffer.byteLength), objectKey } as any;
    return { meta, realPath: publicUrl };
  }

  async deleteFile(cfg: S3Config, fileName: string, type: StaticType, objectKeyOverride?: string) {
    try {
      const objectKey = objectKeyOverride || this.buildObjectKey(cfg, fileName, type);
      const { requestUrl } = this.buildObjectUrl(cfg, objectKey);
      const payloadHash = sha256Hex('');
      const headers = this.signHeaders(cfg, 'DELETE', requestUrl, payloadHash);
      const res = await fetch(requestUrl.toString(), {
        method: 'DELETE',
        headers,
      });
      if (!res.ok && res.status !== 404) {
        this.logger.warn(`S3 删除对象失败 (${res.status}): ${objectKey}`);
      }
    } catch (err: any) {
      this.logger.warn(`S3 删除异常: ${err?.message || err}`);
    }
  }

  async testConnection(cfg: S3Config) {
    const endpoint = String(cfg.endpoint || '').trim().replace(/\/+$/, '');
    const bucket = String(cfg.bucket || '').trim();
    if (!endpoint || !bucket || !cfg.accessKeyId || !cfg.secretAccessKey) {
      throw new Error('请填写完整的 Endpoint、Bucket、AccessKeyId 和 SecretAccessKey');
    }
    const epUrl = new URL(endpoint);
    const requestUrl =
      cfg.forcePathStyle !== false
        ? new URL(`${epUrl.origin}/${bucket}`)
        : new URL(`${epUrl.protocol}//${bucket}.${epUrl.host}/`);
    const payloadHash = sha256Hex('');
    const headers = this.signHeaders(cfg, 'HEAD', requestUrl, payloadHash);
    const res = await fetch(requestUrl.toString(), { method: 'HEAD', headers });
    if (!res.ok) {
      throw new Error(`S3 连通性测试失败 (${res.status})`);
    }
    return { ok: true, status: res.status };
  }
}
