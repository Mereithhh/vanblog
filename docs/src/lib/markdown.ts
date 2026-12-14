import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import { marked } from 'marked';
import { slugifyHeading, type DocHeading } from './docsRegistry';

function preprocessVuePressSyntax(md: string): string {
  // Convert VuePress ::: tip / warning / info / danger / note containers into callout HTML
  let out = md.replace(
    /^:::\s*(tip|warning|info|danger|note)(?:\s+([^\n]*))?\r?\n([\s\S]*?)^:::\s*$/gim,
    (_m, rawType: string, customTitle: string | undefined, content: string) => {
      const kind = rawType.toLowerCase();
      const title = (customTitle || kind.toUpperCase()).trim();
      const inner = marked.parse(content.trim(), { gfm: true }) as string;
      return `<div class="vb-callout vb-callout-${kind}"><div class="vb-callout-title">${title}</div><div>${inner}</div></div>\n`;
    },
  );
  // Convert VuePress @tab labels into readable H3 sections
  out = out.replace(/^@tab\s+(.+)$/gm, '### $1');
  // Strip any leftover VuePress ::: / :::: details or code-tabs wrappers gracefully
  out = out.replace(/^:{3,}\s*[^\n]*$/gm, '');
  // Rewrite relative ./assets/ or ../assets/ image links to /assets/
  out = out.replace(/\]\((?:\.\.?\/)+assets\//g, '](/assets/');
  out = out.replace(/src="(?:\.\.?\/)+assets\//g, 'src="/assets/');
  // Existing readers may still have the previous release's screenshots cached.
  out = out.replace(/(\/assets\/v2\/[\w-]+\.webp)(?=\)|")/g, '$1?v=' + __VANBLOG_VERSION__);
  // Remove VuePress [[toc]] macro
  out = out.replace(/\[\[toc\]\]/gi, '');
  return out;
}

export function renderDocMarkdown(rawBody: string) {
  const headings: DocHeading[] = [];
  const ids = new Set<string>();
  const prepared = preprocessVuePressSyntax(rawBody);
  const renderer = new marked.Renderer();

  renderer.heading = ({ tokens, depth }) => {
    const html = marked.Parser.parseInline(tokens);
    const text = html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const base = slugifyHeading(text) || 'section';
    let id = base;
    let suffix = 1;
    while (ids.has(id)) id = base + '-' + suffix++;
    ids.add(id);
    if (depth === 2 || depth === 3) headings.push({ id, text, level: depth });
    return `<h${depth} id="${id}">${html}</h${depth}>`;
  };

  renderer.code = ({ text, lang }) => {
    const cleanLang = String(lang || '')
      .trim()
      .split(/[\s{]/)[0]
      .toLowerCase();
    let highlighted = '';
    try {
      if (cleanLang && hljs.getLanguage(cleanLang)) {
        highlighted = hljs.highlight(text, { language: cleanLang }).value;
      } else {
        highlighted = hljs.highlightAuto(text).value;
      }
    } catch {
      highlighted = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    return `<pre><code class="hljs language-${cleanLang || 'text'}">${highlighted}</code></pre>`;
  };

  renderer.link = ({ href, title, tokens }) => {
    const label = marked.Parser.parseInline(tokens);
    let url = String(href || '#');
    const isExternal = /^https?:\/\//i.test(url);
    if (!isExternal && url.endsWith('.md')) {
      url = url.replace(/\.md$/, '');
    }
    const titleAttr = title ? ` title="${title.replace(/"/g, '&quot;')}"` : '';
    const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${url}"${titleAttr}${extra}>${label}</a>`;
  };

  const rawHtml = marked.parse(prepared, { gfm: true, breaks: false, renderer }) as string;
  const html = DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['target', 'rel', 'id', 'class'],
  });
  return { html, headings };
}
