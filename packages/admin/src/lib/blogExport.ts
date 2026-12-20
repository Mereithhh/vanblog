import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import { draftFields, record, planFor, type Issue, type Row } from './migration';
import { inspectArchive, markdownRow } from './archive';

const converter = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
});
converter.use(gfm);
converter.addRule('excerpt', {
  filter: (node) => node.nodeName === 'HR' && node.hasAttribute('data-more'),
  replacement: () => '\n\n<!-- more -->\n\n',
});
function address(value: string, base = '') {
  if (!value) return '';
  try {
    const u = new URL(value, base || undefined);
    if (['https:', 'http:'].includes(u.protocol) && !u.username && !u.password) return u.href;
  } catch {}
  return '';
}
// A template is inert: parsing an export must not load the old site's images, scripts or frames.
function markdown(html: string, base: string, issues: Issue[]) {
  const el = document.createElement('template');
  el.innerHTML = html.replace(/<!--\s*more(?:\s+.*?)?-->/gi, '<hr data-more>');
  for (const n of el.content.querySelectorAll(
    'script,style,iframe,object,embed,form,base,link,svg,video,audio,template',
  )) {
    n.remove();
    issues.push('unsupported');
  }
  for (const n of el.content.querySelectorAll('*')) {
    for (const attr of Array.from(n.attributes)) {
      if (!['src', 'href', 'alt', 'title', 'data-more', 'class'].includes(attr.name)) {
        n.removeAttribute(attr.name);
        continue;
      }
      if (attr.name === 'src' || attr.name === 'href') {
        if (attr.name === 'href' && attr.value.startsWith('#')) continue;
        const url = address(attr.value, base);
        if (url) n.setAttribute(attr.name, url);
        else if (/^(?:\/(?!\/)|\.\.?\/|[^\s:/]+\/)[^\s]*$/.test(attr.value)) {
          issues.push('missing');
        } else {
          n.removeAttribute(attr.name);
          issues.push('unsupported');
        }
      }
    }
  }
  if (/\[(?:gallery|caption|audio|video|embed)\b/i.test(html)) issues.push('unsupported');
  return converter.turndown(el.content).trim();
}
function child(el: Element, key: string) {
  return Array.from(el.children).find((n) =>
    key.includes(':') ? n.tagName === key : n.localName === key,
  );
}
function val(el: Element, key: string) {
  return child(el, key)?.textContent?.trim() || '';
}
function decode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
function wpDate(value: string) {
  return value && !value.startsWith('0000') ? value.replace(' ', 'T') + 'Z' : undefined;
}
function xmlPlan(text: string, fallback: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('xml');
  const root = new DOMParser().parseFromString(text, 'application/xml').documentElement;
  if (root.localName === 'parsererror' || root.querySelector('parsererror')) throw Error('xml');
  const atom = root.localName === 'feed';
  const channel = atom ? root : child(root, 'channel');
  if (!channel) throw Error('xml');
  const entries = Array.from(channel.children).filter(
    (n) => n.localName === (atom ? 'entry' : 'item'),
  );
  const wp = !!child(channel, 'wp:wxr_version') || entries.some((e) => !!child(e, 'wp:post_type'));
  const rows: Row[] = [];
  let skipped = 0;
  const covers = new Map<string, string>();
  if (wp)
    for (const e of entries)
      if (val(e, 'wp:post_type') === 'attachment')
        covers.set(val(e, 'wp:post_id'), address(val(e, 'wp:attachment_url')));
  for (const item of entries) {
    const type = val(item, 'wp:post_type'),
      status = val(item, 'wp:status');
    const kids = Array.from(item.children);
    const cats = kids.filter((n) => n.localName === 'category');
    const kind = cats
      .find(
        (n) =>
          n.getAttribute('scheme')?.includes('kind#') ||
          n.getAttribute('scheme')?.endsWith('/kind'),
      )
      ?.getAttribute('term');
    if (
      (wp && (type !== 'post' || ['trash', 'auto-draft', 'inherit'].includes(status))) ||
      (atom && kind && !kind.endsWith('#post'))
    ) {
      skipped++;
      continue;
    }
    const issues: Issue[] = [];
    if (
      (wp && status !== 'publish') ||
      (atom && item.getElementsByTagNameNS('*', 'draft')[0]?.textContent?.trim() === 'yes')
    )
      issues.push('draft');
    const link = address(
      atom
        ? kids
            .find(
              (n) =>
                n.localName === 'link' &&
                (!n.hasAttribute('rel') || n.getAttribute('rel') === 'alternate'),
            )
            ?.getAttribute('href') || ''
        : val(item, 'link'),
    );
    const base = link || address(val(channel, 'link'));
    const full = atom ? child(item, 'content') : child(item, 'content:encoded');
    const body = full?.textContent?.trim() ? full : child(item, atom ? 'summary' : 'description');
    if (body !== full) issues.push('partial');
    const raw = body?.textContent?.trim() || '';
    const format = body?.getAttribute('type') || 'text';
    const content =
      atom && format === 'text'
        ? raw
        : markdown(atom && format === 'xhtml' ? body?.innerHTML || '' : raw, base, issues);
    const label = (c: Element) => c.getAttribute('term') || c.textContent?.trim() || '';
    const tags = cats
      .filter((c) => (wp ? c.getAttribute('domain') === 'post_tag' : label(c) !== kind))
      .map(label);
    const category = cats.find((c) => c.getAttribute('domain') === 'category')?.textContent?.trim();
    const thumbnail = kids.find(
      (n) => n.tagName === 'wp:postmeta' && val(n, 'wp:meta_key') === '_thumbnail_id',
    );
    const cover = thumbnail
      ? covers.get(val(thumbnail, 'wp:meta_value'))
      : address(child(item, 'media:thumbnail')?.getAttribute('url') || '', base);
    if (thumbnail && !cover) issues.push('missing');
    const title = val(item, 'title');
    const fields = draftFields(
      {
        category,
        tags,
        cover,
        slug: decode(val(item, 'wp:post_name')),
        date:
          wpDate(val(item, 'wp:post_date_gmt')) ||
          val(item, 'pubDate') ||
          val(item, 'published') ||
          val(item, 'dc:date') ||
          val(item, 'updated'),
        updated: wpDate(val(item, 'wp:post_modified_gmt')) || val(item, 'updated'),
        private: status === 'private' || !!val(item, 'wp:post_password'),
        comments: val(item, 'wp:comment_status') !== 'closed',
      },
      fallback,
      title,
      content,
    );
    rows.push(
      record(link || val(item, 'wp:post_id') || title || '#' + (rows.length + 1), fields, issues),
    );
    if (rows.length > 2000) throw Error('limit');
  }
  return planFor(wp ? 'WordPress WXR' : atom ? 'Atom' : 'RSS', rows, {}, skipped);
}

function ghostPlan(text: string, category: string, base: string) {
  const json = JSON.parse(text);
  if (json?.meta?.siteInfo && json?.articles) throw Error('backup');
  const data = json?.db?.[0]?.data || json?.data;
  if (!Array.isArray(data?.posts)) throw Error('ghost');
  const labels = new Map<string, string>();
  for (const tag of data.tags || [])
    if (tag.name && !tag.name.startsWith('#')) labels.set(String(tag.id), tag.name);
  const groups = new Map<string, string[]>();
  for (const pair of data.posts_tags || []) {
    const id = String(pair.post_id),
      name = labels.get(String(pair.tag_id));
    if (!name) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(name);
  }
  const rows: Row[] = [];
  let skipped = 0;
  for (const p of data.posts) {
    if (p.page === true || p.page === 1 || (p.type && p.type !== 'post')) {
      skipped++;
      continue;
    }
    const issues: Issue[] = [];
    if (p.status !== 'published') issues.push('draft');
    const replaceSite = (s: string) =>
      String(s || '').replace(/__GHOST_URL__/g, () => base.replace(/\/$/, ''));
    if (!base && /__GHOST_URL__/.test([p.html, p.markdown, p.feature_image].join('')))
      issues.push('missing');
    const content = p.markdown
      ? replaceSite(p.markdown)
      : p.html
        ? markdown(replaceSite(p.html), base, issues)
        : String(p.plaintext || '');
    if (!p.html && !p.markdown) issues.push('partial');
    const cover = replaceSite(p.feature_image);
    const slug = String(p.slug || '');
    const draft = draftFields(
      {
        slug,
        private: !!p.visibility && p.visibility !== 'public',
        date: p.published_at || p.created_at,
        updated: p.updated_at,
        tags: groups.get(String(p.id)) || [],
        cover: address(cover, base) || (/^(?:\/(?!\/)|__GHOST_URL__)/.test(cover) ? cover : ''),
      },
      category,
      String(p.title || slug),
      content,
    );
    rows.push(record(address(p.url || '', base) || slug || String(p.id), draft, issues));
    if (rows.length > 2000) throw Error('limit');
  }
  return planFor('Ghost', rows, {}, skipped);
}

export async function inspectExport(file: File, category: string, site: string) {
  if (file.size > 50 * 1024 * 1024) throw Error('limit');
  if (/\.zip$/i.test(file.name))
    return inspectArchive(new Uint8Array(await file.arrayBuffer()), category);
  if (file.size > 15 * 1024 * 1024) throw Error('limit');
  const text = (await file.text()).trimStart();
  if (/\.(md|markdown)$/i.test(file.name))
    return planFor('Markdown', [markdownRow(file.name, text, category)]);
  if (text.startsWith('{')) {
    const base = address(site.trim());
    if (site.trim() && !base) throw Error('site');
    return ghostPlan(text, category, base);
  }
  return xmlPlan(text, category);
}
