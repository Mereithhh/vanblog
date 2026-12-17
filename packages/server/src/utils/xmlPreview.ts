import type { RequestHandler } from 'express';
import fs from 'node:fs';
import path from 'node:path';

const copy = {
  'zh-CN': {
    home: '返回首页',
    sitemap: '站点地图',
    posts: '文章',
    urls: '页面',
    subscribe: '将下面的地址复制到你的订阅阅读器，即可跟踪新文章。',
    crawl: '这里列出了供搜索引擎发现的页面。选择链接即可打开。',
    empty: '暂时没有可显示的内容。',
    xml: '下载 XML',
  },
  'zh-TW': {
    home: '返回首頁',
    sitemap: '網站地圖',
    posts: '文章',
    urls: '頁面',
    subscribe: '將下方網址複製到你的訂閱閱讀器，即可追蹤新文章。',
    crawl: '這裡列出供搜尋引擎探索的頁面。選擇連結即可開啟。',
    empty: '目前沒有可顯示的內容。',
    xml: '下載 XML',
  },
  en: {
    home: 'Back to home',
    sitemap: 'Sitemap',
    posts: 'Posts',
    urls: 'Pages',
    subscribe: 'Copy this URL into your feed reader to follow new posts.',
    crawl: 'These pages are listed for search engines. Select a URL to visit it.',
    empty: 'Nothing to display yet.',
    xml: 'Download XML',
  },
};

type Locale = keyof typeof copy;
type Kind = 'feed' | 'atom' | 'sitemap';
const locales = Object.keys(copy) as Locale[];
const formats: Record<Kind, string> = { feed: 'RSS 2.0', atom: 'Atom 1.0', sitemap: 'XML' };
const paths = new Map<string, Kind>([
  ['/rss/feed.xml', 'feed'],
  ['/rss/atom.xml', 'atom'],
  ['/sitemap/sitemap.xml', 'sitemap'],
]);

const style = `
:root{color-scheme:light dark;--paper:#f8fafc;--ink:#162239;--soft:#53637a;--rule:#dce4ef;--accent:#2354bd;--box:#edf3ff}
@media(prefers-color-scheme:dark){:root{--paper:#11161e;--ink:#edf2fa;--soft:#a3b2c6;--rule:#303c4c;--accent:#9abbff;--box:#1d293d}}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:48rem;margin:auto;padding:0 clamp(18px,5vw,44px) 4rem}
a{color:var(--accent);text-decoration:none}
a:hover,a:focus-visible{text-decoration:underline;text-underline-offset:4px}
nav,header,section a{display:flex;align-items:center;justify-content:space-between;gap:12px}
nav{padding:1.35rem 0;font-size:.9rem;border-bottom:1px solid var(--rule)}
nav span{display:flex;gap:16px;flex-wrap:wrap}
strong{display:block;margin-top:2.5rem;color:var(--accent);font-size:.8rem;letter-spacing:.09em}
h1{font-size:clamp(1.75rem,5vw,2.65rem);letter-spacing:-.03em;line-height:1.25;margin:.4rem 0}
p,small,time{color:var(--soft)}
p{margin:.65rem 0 1rem}
code{display:block;padding:.8rem 1rem;border-radius:.65rem;background:var(--box);font-size:.91rem;user-select:all}
header{margin-top:2.5rem;padding-bottom:.7rem;border-bottom:2px solid var(--ink);font-size:.92rem}
h2{font-size:1rem;margin:0}
small{margin-inline-start:.5rem;font-weight:400;font-variant-numeric:tabular-nums}
section a{padding:1.05rem 0;border-bottom:1px solid var(--rule);color:var(--ink);font-weight:500}
section a:hover{color:var(--accent)}
section a::after{content:'↗';color:var(--soft);font-size:.95rem}
time{font-size:.81rem;font-weight:400;white-space:nowrap;margin-left:auto}
@media(max-width:32rem){nav{flex-wrap:wrap}section a{align-items:start;flex-direction:column;gap:3px}time{margin:0}section a::after{display:none}}
`;

// Only trusted markup or escaped text enters this shell. No article HTML or remote assets.
function page(
  kind: Kind,
  lang: Locale,
  title: string,
  address: string,
  count: string,
  rows: string,
) {
  const t = copy[lang];
  const map = kind === 'sitemap';
  const name = map ? t.sitemap : title;
  return `<html lang="${lang}">
<head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${name} · ${formats[kind]}</title><style>${style}</style>
</head>
<body><main>
<nav><a href="/">← ${t.home}</a><span><a href="/feed.xml">RSS</a><a href="/atom.xml">Atom</a><a href="/sitemap.xml">${t.sitemap}</a></span></nav>
<strong>${formats[kind]}</strong><h1>${name}</h1>
<p>${map ? t.crawl : t.subscribe}</p>${map ? '' : `<code>${address}</code>`}
<header><h2>${map ? t.urls : t.posts}<small>${count}</small></h2>
<a href="/${kind}.xml?raw=1" download="${kind}.xml">${t.xml} ↓</a></header>
<section>${rows || `<p>${t.empty}</p>`}</section>
</main></body></html>`;
}

function row(href: string, label: string, date: string) {
  return `<a href="${href}"><span>${label}</span>${date ? `<time>${date}</time>` : ''}</a>`;
}

const selectors = {
  feed: {
    title: '/rss/channel/title',
    self: "/rss/channel/a:link[@rel='self']/@href",
    entries: '/rss/channel/item',
    link: 'link',
    label: 'title',
    date: 'substring(pubDate, 6, 11)',
  },
  atom: {
    title: '/a:feed/a:title',
    self: "/a:feed/a:link[@rel='self']/@href",
    entries: '/a:feed/a:entry',
    link: 'a:link/@href',
    label: 'a:title',
    date: 'substring(a:updated, 1, 10)',
  },
  sitemap: {
    title: '',
    self: '',
    entries: '/s:urlset/s:url',
    link: 's:loc',
    label: 's:loc',
    date: '',
  },
};

export function stylesheet(kind: Kind, lang: Locale) {
  const q = selectors[kind];
  const value = (xpath: string) => (xpath ? `<xsl:value-of select="${xpath}"/>` : '');
  const rows = `<xsl:for-each select="${q.entries}">
    <xsl:if test="starts-with(${q.link}, 'https://') or starts-with(${q.link}, 'http://')">
      ${row(`{${q.link}}`, value(q.label), value(q.date))}
    </xsl:if>
  </xsl:for-each>
  <xsl:if test="not(${q.entries})"><p>${copy[lang].empty}</p></xsl:if>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
 xmlns:a="http://www.w3.org/2005/Atom" xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"
 exclude-result-prefixes="a s">
<xsl:output method="html" encoding="UTF-8"/>
<xsl:template match="/">
${page(kind, lang, value(q.title), value(q.self), value(`count(${q.entries})`), rows)}
</xsl:template></xsl:stylesheet>`;
}

function escapeText(text: string) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface PreviewEntry {
  url: string;
  title?: string;
  date?: string;
}

export function writeStyledXml(
  dir: string,
  kind: Kind,
  xml: string,
  entries: PreviewEntry[],
  title = '',
  address = '',
) {
  const instruction = `<?xml-stylesheet type="text/xsl" href="/rss/${kind}.xsl"?>`;
  const doc = xml.replace(/^(<\?xml\s[^?]*\?>\s*)?/, (prefix) => prefix + instruction + '\n');
  fs.writeFileSync(path.join(dir, kind + '.xml'), doc);

  // Pre-render the index for browsers without XSLT support. Avoid parsing
  // a full-content feed on every navigation.
  const links = entries.filter(({ url }) => /^https?:\/\//i.test(url));
  const rows = links
    .map(({ url, title, date }) => row(escapeText(url), escapeText(title || url), escapeText(date)))
    .join('\n');
  for (const locale of locales) {
    const html = page(
      kind,
      locale,
      escapeText(title),
      escapeText(address),
      String(links.length),
      rows,
    );
    fs.writeFileSync(path.join(dir, `${kind}.${locale}.html`), '<!doctype html>' + html);
  }
}

export function xmlPreview(staticRoot: string): RequestHandler {
  return async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const xsl = /^\/rss\/(feed|atom|sitemap)\.xsl$/.exec(req.path);
    const kind = paths.get(req.path);
    if (!xsl && !kind) return next();
    res.vary('Accept-Language');
    const lang = (req.acceptsLanguages(...locales) || 'zh-CN') as Locale;
    if (xsl) {
      res.type('application/xslt+xml').send(stylesheet(xsl[1] as Kind, lang));
      return;
    }

    // Caddy has already rewritten the public URLs. Keep XML as the default,
    // including for clients with a broad Accept header and programmatic fetches.
    res.vary('Sec-Fetch-Mode').vary('Sec-Fetch-Dest').vary('Accept');
    if (
      req.get('Sec-Fetch-Mode') === 'navigate' &&
      req.get('Sec-Fetch-Dest') === 'document' &&
      req.get('Accept')?.includes('text/html') &&
      req.accepts('html') &&
      req.query.raw !== '1'
    ) {
      // During an upgrade the previous XML can still be present before the first refresh.
      const preview = req.path.replace(/\.xml$/, `.${lang}.html`);
      const [xml, html] = await Promise.all(
        [req.path, preview].map((file) =>
          fs.promises.stat(path.join(staticRoot, file)).catch(() => null),
        ),
      );
      if (xml?.isFile() && html?.isFile() && html.mtimeMs >= xml.mtimeMs) {
        res.set('Cache-Control', 'private, no-store');
        res.set(
          'Content-Security-Policy',
          "default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; base-uri 'none'",
        );
        req.url = preview;
      }
    }
    next();
  };
}
