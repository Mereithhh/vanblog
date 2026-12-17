import fm from 'front-matter';
import { strFromU8, unzipSync } from 'fflate';
import { parseTagTokens } from './utils';

const image = /\.(jpe?g|png|gif|webp|avif)$/i;
const limit = 1024 * 1024;
function relativePath(doc: string, url: string) {
  if (!url || /^(?:[a-z][a-z\d+.-]*:|[/\\#])/i.test(url)) return;
  const stack = doc.split('/').slice(0, -1);
  const path = decodeURIComponent(url.split(/[?#]/)[0]).replace(/\\/g, '/');
  for (const part of path.split('/')) {
    if (part === '..') {
      if (!stack.length) return '';
      stack.pop();
    } else if (part !== '.' && part) stack.push(part);
  }
  return stack.join('/');
}

// Keep archives in memory only. Ignore Markdown examples, external URLs and
// absolute site paths. A relative image is always resolved from its own file.
function rewrite(content: string, map: (url: string) => string) {
  const refs = new Set(
    Array.from(content.matchAll(/!\[([^\]\n]*)\]\[([^\]\n]*)\]/g), (m) =>
      (m[2] || m[1]).toLowerCase(),
    ),
  );
  return content.replace(
    /```[^]*?```|~~~[^]*?~~~|`[^`\n]*`|(?:!\[[^\]\n]*\]\(\s*|<img\b[^>]*?\bsrc\s*=\s*|^ {0,3}\[([^\]\n]+)\]:\s*)(?:<([^>\n]+)>|"([^"\n]+)"|'([^'\n]+)'|([^)\s>]+))/gim,
    (match, ref, ...parts) => {
      if (ref && !refs.has(ref.toLowerCase())) return match;
      const raw = parts.slice(0, 4).find(Boolean);
      if (!raw) return match;
      const start = match.lastIndexOf(raw);
      return match.slice(0, start) + map(raw) + match.slice(start + raw.length);
    },
  );
}
export function inspectArchive(bytes: Uint8Array, defaultCategory: string) {
  const names = new Set<string>();
  let total = 0;
  if (bytes.length > 50 * limit) throw Error('ZIP > 50 MB');
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      if (name.endsWith('/') || name.startsWith('__MACOSX/')) return false;
      if (
        name.startsWith('/') ||
        name.includes('\\') ||
        /[\x00-\x1f]/.test(name) ||
        name
          .split('/')
          .some((s) => !s || ['.', '..', '__proto__', 'prototype', 'constructor'].includes(s)) ||
        names.has(name)
      )
        throw Error('Invalid path: ' + name);
      names.add(name);
      total += originalSize;
      if (names.size > 1000 || total > 100 * limit || originalSize > 15 * limit)
        throw Error('ZIP > 100 MB, file > 15 MB or > 1000 files');
      return image.test(name) || /\.md$/i.test(name);
    },
  });
  const docs = Object.keys(files).filter((k) => /\.md$/i.test(k));
  if (!docs.length || docs.length > 200) throw Error('1–200 Markdown files required');
  const images = new Set<string>(),
    missing = new Set<string>(),
    titles = new Set<string>(),
    duplicates = new Set<string>();
  const drafts = docs.map((doc) => {
    const parsed = fm<any>(strFromU8(files[doc]), { allowUnsafe: false });
    const a = parsed.attributes || {};
    const title = String(a.title || doc.split('/').pop()!.slice(0, -3)).trim();
    if (titles.has(title)) duplicates.add(title);
    titles.add(title);
    const cover = String(a.cover || a.image || '');
    const map = (url: string, uploaded?: Map<string, string>) => {
      const key = relativePath(doc, url);
      if (key === undefined) return url;
      if (!image.test(key) || !Object.prototype.hasOwnProperty.call(files, key)) {
        missing.add(doc + ' → ' + url);
        return url;
      }
      images.add(key);
      return uploaded?.get(key) || url;
    };
    map(cover);
    rewrite(parsed.body, map);
    return {
      title,
      build: (uploaded: Map<string, string>) => ({
        title,
        category: String(a.category || defaultCategory),
        tags: Array.isArray(a.tags) ? a.tags.map(String) : parseTagTokens(String(a.tags || '')),
        content: rewrite(parsed.body, (url) => map(url, uploaded)),
        cover: map(cover, uploaded),
        pathname: String(a.slug || a.pathname || ''),
        private: /^(true|1)$/i.test(String(a.private)),
        hidden: /^(true|1)$/i.test(String(a.hidden)),
        series: String(a.series || '').slice(0, 100),
        chapter: Math.min(1000000, Math.max(0, Math.trunc(Number(a.chapter) || 0))),
        disableComments: a.comment === false,
      }),
    };
  });
  return { drafts, images, missing, duplicates, files };
}
