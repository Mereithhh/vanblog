import { BadRequestException } from '@nestjs/common';
import path from 'path';

/** Extensions that may be written by the image pipeline. */
export const STORED_IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif']);

/**
 * Extensions that may be served from the image upload directories.
 * ico/bmp stay so older favicons and bitmaps already on disk still load.
 * html, svg, and script types are intentionally absent.
 */
export const SERVE_IMAGE_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  ico: 'image/x-icon',
  bmp: 'image/bmp',
};

export const UPLOAD_STATIC_CSP = "default-src 'none'; script-src 'none'; sandbox";

const PRIVATE_STATIC_DIR_SET = new Set<string>(['backups', 'export', '.attachments']);
const IMAGE_STATIC_DIR_SET = new Set<string>(['img', 'tmp', 'media']);

type StaticRequest = {
  originalUrl?: string;
  baseUrl?: string;
  url?: string;
};

type HeaderResponse = {
  setHeader(name: string, value: string): void;
  status?(code: number): { send(body?: string): void; end(): void };
  end?(): void;
};

export function extensionOf(filePath: string): string {
  const base = filePath.split('?')[0].split('#')[0];
  const name = base.slice(base.lastIndexOf('/') + 1);
  if (!name.includes('.')) {
    return '';
  }
  return name.slice(name.lastIndexOf('.') + 1).toLowerCase();
}

export function resolveSafeImagePath(rootDir: string, fileName: string): string {
  const safeName = path.basename(fileName);
  if (!safeName || safeName !== fileName || safeName.includes('..') || safeName.includes('\0')) {
    throw new BadRequestException('非法文件名');
  }
  const ext = extensionOf(safeName);
  if (!STORED_IMAGE_EXTENSIONS.has(ext)) {
    throw new BadRequestException('无法解析图片');
  }
  const dir = path.resolve(rootDir);
  const srcPath = path.resolve(dir, safeName);
  const rel = path.relative(dir, srcPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new BadRequestException('非法文件名');
  }
  return srcPath;
}

function stripQueryAndHash(url: string): string {
  return String(url || '').split('?')[0].split('#')[0];
}

function candidatePathnames(req: StaticRequest): string[] {
  const out: string[] = [];
  if (req.originalUrl) {
    out.push(stripQueryAndHash(req.originalUrl));
  }
  const base = stripQueryAndHash(req.baseUrl || '');
  const rel = stripQueryAndHash(req.url || '');
  if (base || rel) {
    const combined =
      base && !rel.toLowerCase().startsWith(base.toLowerCase())
        ? `${base}${rel.startsWith('/') ? rel : `/${rel}`}`
        : rel;
    if (combined && !out.includes(combined)) {
      out.push(combined);
    }
  }
  return out;
}

function isStaticCandidate(raw: string): boolean {
  if (/^\/+static(\/|\\|%2f|%5c|$)/i.test(raw)) {
    return true;
  }
  try {
    const decoded = decodeURIComponent(raw).replace(/\\/g, '/');
    return /^\/+static(\/|$)/i.test(decoded);
  } catch {
    return false;
  }
}

function isStaticScope(req: StaticRequest, candidates: string[]): boolean {
  const base = stripQueryAndHash(req.baseUrl || '').replace(/\\/g, '/');
  if (/^\/+static(\/|$)/i.test(base)) {
    return true;
  }
  return candidates.some((c) => isStaticCandidate(c));
}

/**
 * Decode and POSIX-normalize a /static request path.
 * Returns null (fail-closed) on invalid percent-encoding, NUL bytes,
 * backslashes, dot-dot traversal segments, or paths escaping /static.
 */
export function normalizeStaticPathname(pathOnly: string): string | null {
  if (!pathOnly || pathOnly.includes('\0')) {
    return null;
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathOnly);
  } catch {
    return null;
  }
  if (!decoded || decoded.includes('\0') || decoded.includes('\\')) {
    return null;
  }
  const rawSegments = decoded.split('/');
  if (rawSegments.some((seg) => seg === '..')) {
    return null;
  }
  const normalized = path.posix.normalize(decoded);
  if (!/^\/static(\/|$)/i.test(normalized)) {
    return null;
  }
  return normalized;
}

function uploadRelative(pathname: string): string | null {
  const matched = pathname.match(/^\/static\/(img|tmp|media)(?:\/(.*))?$/i);
  if (!matched) {
    return null;
  }
  return matched[2] ?? '';
}

function isSingleFileName(rel: string): boolean {
  return Boolean(rel) && !rel.includes('/') && !rel.includes('\\') && !rel.includes('..') && !rel.includes('\0');
}

function denyUpload(res: HeaderResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', UPLOAD_STATIC_CSP);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  if (res.status) {
    res.status(404).send('Not found');
    return;
  }
  res.end?.();
}

function isPrivateStaticPath(pathname: string): boolean {
  const segments = pathname.split('/').filter(Boolean);
  // segments[0] is "static"; segments[1] is the top-level entry under staticPath.
  if (segments.length < 2) {
    return true;
  }
  const topEntry = segments[1].toLowerCase();
  if (PRIVATE_STATIC_DIR_SET.has(topEntry)) {
    return true;
  }
  if (segments.slice(1).some((seg) => seg.startsWith('.'))) {
    return true;
  }
  return false;
}

/**
 * Image upload directories (img, tmp, media) only respond for a single image file.
 * Private directories (backups, export, .attachments) and any dotfile/dotdir under
 * /static are never served publicly, even with non-normalized URLs.
 * Custom pages (/static/customPage/...) and public root assets (e.g. demo scripts) continue working.
 */
export function guardUploadStatic(req: StaticRequest, res: HeaderResponse, next: () => void) {
  const candidates = candidatePathnames(req);
  if (!isStaticScope(req, candidates)) {
    next();
    return;
  }
  if (candidates.length === 0) {
    denyUpload(res);
    return;
  }
  let imageMime: string | undefined;
  for (const raw of candidates) {
    const pathname = normalizeStaticPathname(raw);
    if (pathname == null || isPrivateStaticPath(pathname)) {
      denyUpload(res);
      return;
    }
    const rel = uploadRelative(pathname);
    if (rel != null) {
      const mime = isSingleFileName(rel) ? SERVE_IMAGE_MIME[extensionOf(rel)] : undefined;
      if (!mime) {
        denyUpload(res);
        return;
      }
      imageMime = mime;
    }
  }
  if (imageMime) {
    res.setHeader('Content-Type', imageMime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', UPLOAD_STATIC_CSP);
    res.setHeader('Content-Disposition', 'inline');
  }
  next();
}

export function applyStaticFileHeaders(res: { setHeader(name: string, value: string): void }, filePath: string) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const ext = extensionOf(filePath);
  const parent = path.basename(path.dirname(filePath)).toLowerCase();
  const mime = SERVE_IMAGE_MIME[ext];
  if (IMAGE_STATIC_DIR_SET.has(parent)) {
    if (mime) {
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Security-Policy', UPLOAD_STATIC_CSP);
      res.setHeader('Content-Disposition', 'inline');
    }
    return;
  }
  if (ext === 'webp' || ext === 'avif') {
    res.setHeader('Content-Type', SERVE_IMAGE_MIME[ext]);
  }
}
