import { describe, expect, it } from 'vitest';
import { computeLineDiff } from '../../src/lib/diff';
import { auditArticleGeo } from '../../src/lib/geoAudit';
import { localizeItem, resolveAdminLocale, t } from '../../src/lib/i18n';
import {
  markdownToTiptapHtml,
  renderMarkdownPreview,
  tiptapHtmlToMarkdown,
} from '../../src/lib/markdownCodec';
import {
  applySoftLineBreakToText,
  buildAuditSearchUrl,
  escapeLogHtml,
  parseTagTokens,
} from '../../src/lib/utils';
import { buildAdminWebMcpTools } from '../../src/lib/webmcp';

describe('VanBlog v2.0 Admin Core & Editor Codec', () => {
  it('round-trips Markdown <-> TipTap HTML without losing headings, lists, tables, code langs, tasks, or <!-- more -->', () => {
    const sample = [
      '## Architecture',
      '',
      'VanBlog **v2.0** supports *dual-mode* editing with `inline code`.',
      '',
      '<!-- more -->',
      '',
      '- [x] CodeMirror 6 Source Mode',
      '- [ ] TipTap Rich Block Mode',
      '',
      '| Feature | Status |',
      '| --- | --- |',
      '| WebMCP | Ready |',
      '',
      '```ts',
      'const ok: boolean = true;',
      '```',
      '',
      '$$',
      'E = mc^2',
      '$$',
    ].join('\n');

    const html = markdownToTiptapHtml(sample);
    expect(html).toContain('data-vanblog-more="true"');
    expect(html).toContain('data-type="taskList"');
    expect(html).toContain('language-ts');

    const back = tiptapHtmlToMarkdown(html);
    expect(back).toContain('## Architecture');
    expect(back).toContain('**v2.0**');
    expect(back).toContain('<!-- more -->');
    expect(back).toContain('- [x] CodeMirror 6 Source Mode');
    expect(back).toContain('- [ ] TipTap Rich Block Mode');
    expect(back).toContain('| Feature | Status |');
    expect(back).toContain('```ts');
    expect(back).toContain('E = mc^2');
  });

  it('renders live preview with line numbers, assembly highlight, KaTeX, Mermaid placeholder, and XSS sanitization', () => {
    const md = [
      '```asm',
      'mov eax, 1',
      'ret',
      '```',
      '',
      'Inline math: $a^2 + b^2 = c^2$',
      '',
      '```mermaid',
      'graph TD; A-->B;',
      '```',
      '',
      '<script>window.__xss=1</script>',
    ].join('\n');

    const html = renderMarkdownPreview(md);
    expect(html).toContain('vb-code-line');
    expect(html).toContain('vb-line-no');
    expect(html).toContain('hljs-');
    expect(html).toContain('katex');
    expect(html).toContain('vb-mermaid-block');
    expect(html).not.toContain('<script>');
  });

  it('audits SEO & GEO readiness accurately', () => {
    const poor = auditArticleGeo({ title: 'Hi', content: 'short', tags: [] });
    expect(poor.score).toBeLessThan(50);

    const rich = auditArticleGeo({
      title: 'VanBlog v2.0 Architecture & GEO Guide',
      pathname: 'vanblog-v2-geo',
      tags: ['VanBlog', 'GEO'],
      content:
        'Lead summary paragraph that is long enough to populate llms.txt cleanly.\n\n<!-- more -->\n\n## Architecture\n\n' +
        'Detailed technical engineering analysis. '.repeat(55) +
        '\n\n## FAQ\n\n### Does VanBlog support SQLite?\nYes, built-in Drizzle SQLite.\n',
    });
    expect(rich.score).toBeGreaterThanOrEqual(90);
    expect(rich.grade).toBe('A');
  });

  it('computes line-level diff for Inline AI review', () => {
    const diff = computeLineDiff('hello\nold line\nkeep', 'hello\nnew line\nkeep');
    expect(diff.some((d) => d.type === 'del' && d.text === 'old line')).toBe(true);
    expect(diff.some((d) => d.type === 'add' && d.text === 'new line')).toBe(true);
  });

  it('preserves tag token parsing (#489), soft breaks (#311), audit URL (#289), and XSS log escaping (#615)', () => {
    expect(parseTagTokens('AI, VanBlog，SQLite；Next.js\nMulti Word')).toEqual([
      'AI',
      'VanBlog',
      'SQLite',
      'Next.js',
      'Multi Word',
    ]);
    expect(applySoftLineBreakToText('line1\nline2')).toBe('line1  \nline2');
    expect(buildAuditSearchUrl('login', 1, 20)).toBe('/api/admin/audit?event=login&page=1&pageSize=20');
    expect(escapeLogHtml('<img src=x onerror=alert(1)>')).not.toContain('<img');
  });

  it('supports i18n zh-CN/en/zh-TW and registers all 6 Admin WebMCP tools', () => {
    expect(resolveAdminLocale(undefined)).toBe('zh-CN');
    expect(resolveAdminLocale('en-US')).toBe('en');
    expect(t('themeMarketplace', 'en')).toBe('Theme Marketplace');
    expect(
      localizeItem({ name: '默认', manifest: { i18n: { en: { name: 'Default' } } } }, 'en').name,
    ).toBe('Default');

    const tools = buildAdminWebMcpTools();
    expect(tools.map((x) => x.name)).toEqual([
      'create_or_update_draft',
      'publish_article',
      'moderate_pending_comments',
      'switch_theme',
      'toggle_plugin',
      'trigger_backup',
    ]);
  });
});
