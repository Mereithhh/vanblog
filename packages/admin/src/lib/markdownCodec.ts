import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import x86asm from 'highlight.js/lib/languages/x86asm';
import armasm from 'highlight.js/lib/languages/armasm';
import katex from 'katex';
import { Marked, marked } from 'marked';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

hljs.registerLanguage('x86asm', x86asm);
hljs.registerLanguage('armasm', armasm);
hljs.registerAliases(['asm', 'assembly', 'nasm', 'intel', 'x86'], { languageName: 'x86asm' });
hljs.registerAliases(['arm'], { languageName: 'armasm' });

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeLang(raw?: string): string {
  const l = String(raw || '')
    .trim()
    .toLowerCase();
  if (['asm', 'assembly', 'nasm', 'intel', 'x86'].includes(l)) return 'x86asm';
  if (l === 'arm') return 'armasm';
  return l;
}

export const calloutKinds = ['info', 'note', 'tip', 'warning', 'danger'] as const;
export type CalloutKind = (typeof calloutKinds)[number];

export function calloutMarkdown(kind: CalloutKind, title: string, body: string) {
  const safe = title.replace(/["\r\n]/g, (c) => (c === '"' ? '”' : ' ')).replace(/[{}]/g, '');
  return `:::${kind}${safe ? `{title="${safe}"}` : ''}\n${body}\n:::`;
}

// Parse VanBlog callouts as Markdown blocks. Fenced examples stay literal.
function createMarkdownParser(rich: boolean) {
  return new Marked({
    extensions: [
      {
        name: 'vanblogCallout',
        level: 'block',
        start(src) {
          return src.search(/\n:::(?:tip|info|note|warning|danger)\b/);
        },
        tokenizer(src) {
          if (!src.startsWith(':::')) return;
          const match =
            /^:::(tip|info|note|warning|danger)(?:\{title="([^"\n]*)"\})?[ \t]*\n([\s\S]*?)^:::[ \t]*(?:\n|$)/m.exec(
              src,
            );
          if (!match || match.index !== 0) return;
          return {
            type: 'vanblogCallout',
            raw: match[0],
            kind: match[1],
            title: match[2],
            tokens: this.lexer.blockTokens(match[3]),
          };
        },
        renderer(token) {
          const titles = { tip: '提示', info: '相关信息', note: '注', warning: '注意', danger: '警告' };
          const title = escapeHtml(token.title || titles[token.kind]);
          return `<aside class="vb-callout ${token.kind}" data-callout="${token.kind}" data-title="${title}">${this.parser.parse(token.tokens)}</aside>`;
        },
      },
      // Otherwise Marked interprets "[^1]: note" as a link definition,
      // and switching to rich text silently drops the note from the article.
      {
        name: 'footnoteDefinition',
        level: 'block',
        start: (src) => src.search(/\n {0,3}\[\^[^\]\s]+\]:/),
        tokenizer(src) {
          const m = /^ {0,3}\[\^([^\]\s]+)\]:[ \t]*([^\n]*(?:\n(?: {4}|\t)[^\n]*)*)(?:\n|$)/.exec(src);
          if (m)
            return {
              type: 'footnoteDefinition',
              raw: m[0],
              label: m[1],
              tokens: this.lexer.inlineTokens(m[2].replace(/\n(?: {4}|\t)/g, ' ')),
            };
        },
        renderer(token) {
          const label = escapeHtml(token.label);
          const body = this.parser.parseInline(token.tokens);
          if (rich) return '<p>[^' + label + ']: ' + body + '</p>';
          return (
            '<p class="vb-footnote" id="vb-note-' + label + '"><sup>[' + label + ']</sup> ' + body + '</p>'
          );
        },
      },
      {
        name: 'footnoteReference',
        level: 'inline',
        start: (src) => src.indexOf('[^'),
        tokenizer(src) {
          const m = /^\[\^([^\]\s]+)\](?!\()/.exec(src);
          if (m) return { type: 'footnoteReference', raw: m[0], label: m[1] };
        },
        renderer(token) {
          if (rich) return escapeHtml(token.raw);
          const label = escapeHtml(token.label);
          return '<sup><a href="#vb-note-' + label + '">[' + label + ']</a></sup>';
        },
      },
      // Math must participate in lexing. A global replacement would also
      // rewrite examples in code spans, fences, image URLs or attributes.
      {
        name: 'displayMath',
        level: 'block',
        start: (src) => src.search(/\n\$\$[ \t]*\n/),
        tokenizer(src) {
          const match = /^\$\$[ \t]*\n([\s\S]+?)\n\$\$[ \t]*(?:\n|$)/.exec(src);
          if (match) return { type: 'displayMath', raw: match[0], text: match[1] };
        },
        renderer(token) {
          if (rich)
            return '<pre><code class="language-katex-block">' + escapeHtml(token.text) + '</code></pre>';
          return (
            '<div class="vb-katex-block my-3 overflow-x-auto">' +
            katex.renderToString(token.text.trim(), { displayMode: true, throwOnError: false }) +
            '</div>'
          );
        },
      },
      {
        name: 'inlineMath',
        level: 'inline',
        start: (src) => src.indexOf('$'),
        tokenizer(src) {
          const match = /^(\${1,2})(?!\$)([^\n$]+?)\1(?!\$)/.exec(src);
          if (match?.[2].trim()) return { type: 'inlineMath', raw: match[0], text: match[2] };
        },
        renderer(token) {
          if (rich) return escapeHtml(token.raw);
          return (
            '<span class="vb-katex-inline">' +
            katex.renderToString(token.text.trim(), { throwOnError: false }) +
            '</span>'
          );
        },
      },
    ],
  });
}

const previewParser = createMarkdownParser(false);
const richParser = createMarkdownParser(true);

/**
 * Renders Markdown for the live split-preview pane:
 * - GFM tables, task lists, strikethrough
 * - Highlight.js syntax highlighting (including x86asm / armasm) with line numbers
 * - KaTeX inline & block math
 * - Mermaid diagram containers
 * - Strictly sanitized via DOMPurify
 */
export function renderMarkdownPreview(markdown: string, copyLabel = '复制代码'): string {
  const src = String(markdown || '');
  const renderer = new marked.Renderer();
  renderer.html = ({ text }) =>
    text.replace(/<!--\s*more\s*-->/gi, '<div class="vb-more-divider">摘要截断线 (more)</div>');
  const paragraph = renderer.paragraph.bind(renderer);
  renderer.paragraph = (token) => {
    const image = token.tokens.length === 1 && token.tokens[0];
    if (image && image.type === 'image' && image.title) {
      return (
        '<figure>' +
        renderer.parser.parseInline(token.tokens) +
        '<figcaption>' +
        escapeHtml(image.title) +
        '</figcaption></figure>'
      );
    }
    return paragraph(token);
  };
  renderer.code = ({ text, lang }) => {
    const rawLang = String(lang || '')
      .trim()
      .toLowerCase();
    if (rawLang === 'mermaid') {
      return `<div class="vb-mermaid-block my-3 rounded-lg border border-border bg-card p-3 overflow-x-auto" data-mermaid="${encodeURIComponent(text)}"><pre class="text-xs text-muted-foreground">${escapeHtml(text)}</pre></div>`;
    }
    const mapped = normalizeLang(rawLang);
    let highlighted = '';
    try {
      if (mapped && hljs.getLanguage(mapped)) {
        highlighted = hljs.highlight(text, { language: mapped }).value;
      } else {
        highlighted = hljs.highlightAuto(text).value;
      }
    } catch {
      highlighted = escapeHtml(text);
    }
    const lines = highlighted.split('\n');
    const numbered = lines
      .map(
        (line, i) =>
          `<span class="vb-code-line" data-line="${i + 1}"><span class="vb-line-no" aria-hidden="true">${i + 1}</span><span class="vb-line-content">${line}</span></span>`,
      )
      .join('');
    const language = escapeHtml(rawLang || 'text');
    return (
      '<div class="vb-code-block" data-lang="' +
      language +
      '">' +
      '<div class="vb-code-toolbar"><span>' +
      language +
      '</span>' +
      '<button type="button" class="vb-copy-code">' +
      escapeHtml(copyLabel) +
      '</button></div>' +
      '<pre><code>' +
      numbered +
      '</code></pre></div>'
    );
  };

  const html = previewParser.parse(src, { gfm: true, breaks: false, renderer }) as string;

  if (typeof (DOMPurify as any)?.sanitize === 'function') {
    return DOMPurify.sanitize(html, {
      ADD_TAGS: ['math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'mfrac', 'annotation'],
      ADD_ATTR: ['data-mermaid', 'data-lang', 'data-line', 'aria-hidden', 'target', 'rel'],
    });
  }
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

/**
 * Converts Markdown to clean HTML for TipTap Rich Text mode while preserving
 * task lists, fenced code languages, tables, display math blocks, and <!-- more -->.
 */
export function markdownToTiptapHtml(markdown: string): string {
  const src = String(markdown || '');
  const renderer = new marked.Renderer();
  renderer.html = ({ text }) => text.replace(/<!--\s*more\s*-->/gi, '<hr data-vanblog-more="true" />');
  renderer.listitem = (token: any) => {
    const body = renderer.parser.parse(token.tokens || [], token.loose);
    if (token.task) {
      return `<li data-type="taskItem" data-checked="${token.checked ? 'true' : 'false'}">${body}</li>`;
    }
    return `<li>${body}</li>`;
  };
  renderer.list = (token: any) => {
    const isTask = Array.isArray(token.items) && token.items.some((i: any) => i.task);
    const body = (token.items || []).map((item: any) => renderer.listitem(item)).join('');
    if (isTask) {
      return `<ul data-type="taskList">${body}</ul>`;
    }
    const tag = token.ordered ? 'ol' : 'ul';
    const start = token.ordered && token.start !== 1 ? ' start="' + Number(token.start) + '"' : '';
    return '<' + tag + start + '>' + body + '</' + tag + '>';
  };

  return richParser.parse(src, { gfm: true, breaks: false, renderer }) as string;
}

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
});
turndown.use(gfm);
const escapeText = turndown.escape.bind(turndown);
turndown.escape = (text) =>
  text
    .split(/(\[\^[^\]\s]+\])/g)
    .map((part, i) => (i % 2 ? part : escapeText(part)))
    .join('');

turndown.addRule('vanblogCallout', {
  filter: (node) =>
    node.nodeName === 'ASIDE' &&
    calloutKinds.includes((node as HTMLElement).getAttribute('data-callout') as CalloutKind),
  replacement(content, node) {
    const el = node as HTMLElement;
    const block = calloutMarkdown(
      el.getAttribute('data-callout') as CalloutKind,
      el.getAttribute('data-title') || '',
      content.trim(),
    );
    return '\n\n' + block + '\n\n';
  },
});

turndown.addRule('vanblogMoreDivider', {
  filter: (node) =>
    node.nodeName === 'HR' && (node as HTMLElement).getAttribute('data-vanblog-more') === 'true',
  replacement: () => '\n\n<!-- more -->\n\n',
});

turndown.addRule('tiptapTaskList', {
  filter: (node) => node.nodeName === 'UL' && (node as HTMLElement).getAttribute('data-type') === 'taskList',
  replacement: (content) => `\n${content.trim()}\n\n`,
});

turndown.addRule('tiptapTaskItem', {
  filter: (node) => node.nodeName === 'LI' && (node as HTMLElement).getAttribute('data-type') === 'taskItem',
  replacement: (content, node) => {
    const checked = (node as HTMLElement).getAttribute('data-checked') === 'true';
    const clean = content.trim().replace(/\n+/g, '\n  ');
    return `- [${checked ? 'x' : ' '}] ${clean}\n`;
  },
});

turndown.addRule('fencedCodeWithLang', {
  filter: (node) => node.nodeName === 'PRE' && node.firstChild?.nodeName === 'CODE',
  replacement: (_content, node) => {
    const codeEl = node.firstChild as HTMLElement;
    const cls = codeEl.getAttribute('class') || '';
    const m = cls.match(/language-([\w+-]+)/);
    const lang = m ? m[1] : '';
    const text = (codeEl.textContent || '').replace(/\n$/, '');
    if (lang === 'katex-block') {
      return `\n\n$$\n${text}\n$$\n\n`;
    }
    return `\n\n\`\`\`${lang}\n${text}\n\`\`\`\n\n`;
  },
});

/** Normalizes TipTap's ProseMirror table HTML so turndown-plugin-gfm emits clean GFM pipe tables. */
function normalizeTiptapTables(html: string): string {
  return html.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_full, inner: string) => {
    const cleaned = inner
      .replace(/<colgroup[\s\S]*?<\/colgroup>/gi, '')
      .replace(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_m, tag: string, cell: string) => {
        const unwrapped = cell
          .replace(/^\s*<p\b[^>]*>/i, '')
          .replace(/<\/p>\s*$/i, '')
          .replace(/<\/p>\s*<p\b[^>]*>/gi, '<br>')
          .trim();
        return `<${tag}>${unwrapped}</${tag}>`;
      });
    // If TipTap put header <tr><th>...</th></tr> directly inside <tbody>, split into <thead> + <tbody>
    const tbodyMatch = cleaned.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i);
    if (tbodyMatch && !/<thead\b/i.test(cleaned)) {
      const rows = tbodyMatch[1].match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
      if (rows.length > 0 && /<th\b/i.test(rows[0])) {
        return `<table><thead>${rows[0]}</thead><tbody>${rows.slice(1).join('')}</tbody></table>`;
      }
    }
    return `<table>${cleaned}</table>`;
  });
}

/** Converts TipTap HTML back to clean GFM Markdown with minimal diff & zero data loss. */
export function tiptapHtmlToMarkdown(html: string): string {
  const normalized = normalizeTiptapTables(html || '');
  const md = turndown.turndown(normalized);
  return md.replace(/\n{3,}/g, '\n\n').trim();
}
