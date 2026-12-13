import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import x86asm from 'highlight.js/lib/languages/x86asm';
import armasm from 'highlight.js/lib/languages/armasm';
import katex from 'katex';
import { marked } from 'marked';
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
  const l = String(raw || '').trim().toLowerCase();
  if (['asm', 'assembly', 'nasm', 'intel', 'x86'].includes(l)) return 'x86asm';
  if (l === 'arm') return 'armasm';
  return l;
}

/**
 * Renders Markdown for the live split-preview pane:
 * - GFM tables, task lists, strikethrough
 * - Highlight.js syntax highlighting (including x86asm / armasm) with line numbers
 * - KaTeX inline & block math
 * - Mermaid diagram containers
 * - Strictly sanitized via DOMPurify
 */
export function renderMarkdownPreview(markdown: string): string {
  let src = String(markdown || '');

  // Preserve <!-- more --> as a visual preview divider
  src = src.replace(
    /<!--\s*more\s*-->/gi,
    '\n\n<div class="vb-more-divider">摘要截断线 (more)</div>\n\n',
  );

  // Protect display math $$...$$ and inline $...$ before marked parses them
  const mathTokens: string[] = [];
  src = src.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr) => {
    const idx = mathTokens.length;
    try {
      mathTokens.push(
        `<div class="vb-katex-block my-3 overflow-x-auto">${katex.renderToString(expr.trim(), {
          displayMode: true,
          throwOnError: false,
        })}</div>`,
      );
    } catch {
      mathTokens.push(`<pre>${escapeHtml(expr)}</pre>`);
    }
    return `@@VBMATH_${idx}@@`;
  });

  src = src.replace(/(^|[^\\$])\$([^\n$]+?)\$/g, (m, prefix, expr) => {
    if (!expr.trim()) return m;
    const idx = mathTokens.length;
    try {
      mathTokens.push(
        `<span class="vb-katex-inline">${katex.renderToString(expr.trim(), {
          displayMode: false,
          throwOnError: false,
        })}</span>`,
      );
    } catch {
      mathTokens.push(`<code>${escapeHtml(expr)}</code>`);
    }
    return `${prefix}@@VBMATH_${idx}@@`;
  });

  const renderer = new marked.Renderer();
  renderer.code = ({ text, lang }) => {
    const rawLang = String(lang || '').trim().toLowerCase();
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
          `<span class="vb-code-line" data-line="${i + 1}"><span class="vb-line-no" aria-hidden="true">${i + 1}</span><span class="vb-line-content">${line || ' '}</span></span>`,
      )
      .join('');
    return `<pre class="vb-code-block" data-lang="${escapeHtml(rawLang || 'text')}"><code>${numbered}</code></pre>`;
  };

  let html = marked.parse(src, { gfm: true, breaks: false, renderer }) as string;

  html = html.replace(/@@VBMATH_(\d+)@@/g, (_m, i) => mathTokens[Number(i)] || '');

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
  let src = String(markdown || '');
  // Preserve <!-- more --> as a sentinel <hr data-vanblog-more="true" />
  src = src.replace(/<!--\s*more\s*-->/gi, '\n\n<hr data-vanblog-more="true" />\n\n');
  // Preserve $$...$$ math blocks inside a special fenced code block so TipTap keeps them intact
  src = src.replace(/\$\$\r?\n([\s\S]+?)\r?\n\$\$/g, (_m, expr) => {
    return `\n\`\`\`katex-block\n${expr.trim()}\n\`\`\`\n`;
  });

  const renderer = new marked.Renderer();
  renderer.listitem = (token: any) => {
    const body = marked.parser(token.tokens || [], { gfm: true });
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
    return `<${tag}>${body}</${tag}>`;
  };

  return marked.parse(src, { gfm: true, breaks: false, renderer }) as string;
}

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
});
turndown.use(gfm);

turndown.addRule('vanblogMoreDivider', {
  filter: (node) =>
    node.nodeName === 'HR' && (node as HTMLElement).getAttribute('data-vanblog-more') === 'true',
  replacement: () => '\n\n<!-- more -->\n\n',
});

turndown.addRule('tiptapTaskList', {
  filter: (node) =>
    node.nodeName === 'UL' && (node as HTMLElement).getAttribute('data-type') === 'taskList',
  replacement: (content) => `\n${content.trim()}\n\n`,
});

turndown.addRule('tiptapTaskItem', {
  filter: (node) =>
    node.nodeName === 'LI' && (node as HTMLElement).getAttribute('data-type') === 'taskItem',
  replacement: (content, node) => {
    const checked = (node as HTMLElement).getAttribute('data-checked') === 'true';
    const clean = content.trim().replace(/\n+/g, ' ');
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
