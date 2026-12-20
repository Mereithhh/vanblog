import { draftFields, record, planFor, type Issue } from './migration';
import fm from 'front-matter';
import { strFromU8, unzipSync } from 'fflate';
import { parse as toml } from 'smol-toml';

const image = /\.(jpe?g|png|gif|webp|avif)$/i;
const limit = 1024 * 1024;
function relativePath(doc: string, url: string) {
  if (!url || /^(?:[a-z][a-z\d+.-]*:|[/\\#])/i.test(url)) return;
  const stack = doc.split('/').slice(0, -1);
  let path: string;
  try {
    path = decodeURIComponent(url.split(/[?#]/)[0]).replace(/\\/g, '/');
  } catch {
    return '';
  }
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
      return image.test(name) || /\.(md|markdown)$/i.test(name);
    },
  });
  const docs = Object.keys(files).filter((k) => /\.(md|markdown)$/i.test(k));
  if (!docs.length || docs.length > 200) throw Error('1–200 Markdown files required');
  const posts = docs.filter((doc) => !/(^|\/)_index\.(md|markdown)$/i.test(doc));
  return planFor(
    'Markdown ZIP',
    posts.map((doc) => {
      try {
        return markdownRow(doc, strFromU8(files[doc]), defaultCategory, files);
      } catch {
        return record(doc, draftFields({}, defaultCategory, doc, ''), ['format']);
      }
    }),
    files,
    docs.length - posts.length,
  );
}

export function markdownRow(
  doc: string,
  raw: string,
  category: string,
  files: Record<string, Uint8Array> = {},
) {
  raw = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const t = raw.match(/^\+\+\+[ \t]*\n([\s\S]*?)^\+\+\+[ \t]*(?:\n|$)/m);
  if (/^\+\+\+[ \t]*\n/.test(raw) && t?.index !== 0) throw Error('format');
  const parsed =
    t && t.index === 0
      ? { attributes: toml(t[1]), body: raw.slice(t[0].length) }
      : fm<any>(raw, { allowUnsafe: false });
  if (
    /^---[ \t]*\n/.test(raw) &&
    parsed.body === raw &&
    /^(?:password|private|draft|title|hidden):/m.test(raw)
  )
    throw Error('format');
  const a = parsed.attributes || {};
  const name = doc
    .split('/')
    .pop()!
    .replace(/\.(md|markdown)$/i, '');
  const jekyll = name.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
  const stem = jekyll?.[2] || (name === 'index' ? doc.split('/').at(-2) : '') || name;
  const title = String(a.title || parsed.body.match(/^#\s+(.+)$/m)?.[1] || stem).trim();
  const draft = draftFields({ ...a, date: a.date || jekyll?.[1] }, category, title, parsed.body);
  if (!draft.pathname && jekyll) draft.pathname = jekyll[2];
  const issues: Issue[] = [];
  if (
    /^(true|1)$/i.test(String(a.draft)) ||
    /^(false|0)$/i.test(String(a.published)) ||
    /(^|\/)_drafts\//.test(doc)
  )
    issues.push('draft');
  if (/\{%|{{[<%]/.test(parsed.body)) issues.push('unsupported');
  const images = new Set<string>(),
    missing = new Set<string>();
  const map = (url: string, uploaded?: Map<string, string>) => {
    if (/^\/(?!\/)/.test(url)) missing.add(doc + ' → ' + url);
    const key = relativePath(doc, url);
    if (key === undefined) return url;
    if (!image.test(key) || !Object.prototype.hasOwnProperty.call(files, key)) {
      missing.add(doc + ' → ' + url);
      return url;
    }
    images.add(key);
    return uploaded?.get(key) || url;
  };
  map(draft.cover);
  rewrite(draft.content, map);
  return record(doc, draft, issues, images, missing, (uploaded) => ({
    ...draft,
    content: rewrite(draft.content, (url) => map(url, uploaded)),
    cover: map(draft.cover, uploaded),
  }));
}
