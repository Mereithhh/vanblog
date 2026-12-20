import { importMetadata } from './importMetadata';
import { parseTagTokens } from './utils';

export type Issue =
  | 'partial'
  | 'unsupported'
  | 'private'
  | 'address'
  | 'remote'
  | 'missing'
  | 'draft'
  | 'empty'
  | 'format'
  | 'duplicate'
  | 'collision';
export function draftFields(
  a: Record<string, any>,
  fallback: string,
  title: string,
  content: string,
) {
  const list = (v: any): string[] =>
    Array.isArray(v)
      ? v
          .flat(2)
          .filter((t) => typeof t === 'string')
          .map((t) => t.trim())
          .filter(Boolean)
      : parseTagTokens(String(v || ''));
  const enabled = (v: any) => /^(true|1)$/i.test(String(v));
  const metadata = importMetadata({
    ...a,
    date: a.date || a.publishDate || a.publishdate,
    updated: a.updated || a.lastmod,
    alias: a.alias || a.aliases,
  });
  const cover = a.cover?.image || a.cover || a.image || a.thumbnail || '';
  return {
    ...metadata,
    importedCreatedAt: metadata.createdAt,
    importedUpdatedAt: metadata.updatedAt,
    title: title.trim(),
    content,
    category: list(a.category || a.categories)[0] || fallback,
    tags: Array.from(new Set(list(a.tags))),
    cover: typeof cover === 'string' ? cover : '',
    private:
      enabled(a.private) || (a.password != null && a.password !== false && a.password !== ''),
    hidden: enabled(a.hidden) || enabled(a.hide),
    series: String(a.series || '').slice(0, 100),
    chapter: Math.min(1000000, Math.max(0, Math.trunc(Number(a.chapter) || 0))),
  };
}
export type Draft = ReturnType<typeof draftFields>;
export function record(
  source: string,
  draft: Draft,
  issues: Issue[] = [],
  images = new Set<string>(),
  missing = new Set<string>(),
  build?: (urls: Map<string, string>) => Draft,
) {
  if (!draft.content.trim() || !draft.title.trim()) issues.push('empty');
  if (draft.private) issues.push('private');
  if (
    draft.pathname &&
    (draft.pathname.length > 255 ||
      /[\/\\?#\u0000-\u001f]/.test(draft.pathname) ||
      /^\.\.?$/.test(draft.pathname))
  ) {
    issues.push('address');
    draft.pathname = '';
  }
  if (
    /^(?:https?:)?\/\//i.test(draft.cover) ||
    /(?:!\[[^\]\n]*\]\(\s*<?|<img\b[^>]*?\bsrc=["']?|^\s*\[[^\]\n]+\]:\s*)(?:https?:)?\/\//im.test(
      draft.content,
    )
  )
    issues.push('remote');
  if (missing.size) issues.push('missing');
  return {
    source,
    title: draft.title || source,
    draft,
    issues: [...new Set(issues)],
    images,
    missing,
    build: build || (() => draft),
  };
}
export type Row = ReturnType<typeof record>;
export function planFor(
  format: string,
  drafts: Row[],
  files: Record<string, Uint8Array> = {},
  skipped = 0,
) {
  if (drafts.length > 2000) throw Error('limit');
  const images = new Set<string>(),
    missing = new Set<string>(),
    titles = new Set<string>(),
    duplicates = new Set<string>();
  for (const row of drafts) {
    for (const key of row.images) images.add(key);
    for (const item of row.missing) missing.add(item);
    if (titles.has(row.title)) duplicates.add(row.title);
    titles.add(row.title);
  }
  return { format, drafts, images, missing, duplicates, files, skipped };
}
export type Plan = ReturnType<typeof planFor>;
type Existing = { title: string; pathname?: string; id?: number };
const normalize = (v: string) =>
  String(v || '')
    .normalize('NFC')
    .trim()
    .toLowerCase();
export function markConflicts(rows: Row[], articles: Existing[], drafts: Existing[]) {
  const titles = new Set<string>(),
    paths = new Set<string>();
  function remember(d: Existing) {
    titles.add(normalize(d.title));
    if (d.pathname) paths.add(normalize(d.pathname));
  }
  for (const post of articles) {
    remember(post);
    if (post.id) paths.add(String(post.id));
  }
  drafts.forEach(remember);
  for (const row of rows) {
    row.issues = row.issues.filter((i) => i !== 'duplicate' && i !== 'collision');
    if (titles.has(normalize(row.title))) row.issues.push('duplicate');
    if (row.draft.pathname && paths.has(normalize(row.draft.pathname)))
      row.issues.push('collision');
    if (!row.issues.includes('empty')) remember(row.draft);
  }
}
export function recommended(row: Row) {
  return !row.issues.some((i) =>
    [
      'duplicate',
      'collision',
      'private',
      'empty',
      'partial',
      'unsupported',
      'format',
      'draft',
    ].includes(i),
  );
}
export function conflictFree(row: Row, urls: Map<string, string>) {
  const draft = row.build(urls);
  return row.issues.includes('collision') ? { ...draft, pathname: '' } : draft;
}
