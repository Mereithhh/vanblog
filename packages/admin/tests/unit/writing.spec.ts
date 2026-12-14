import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import {
  formatMarkdown,
  documentOutline,
  hasPublishDivider,
  withSummary,
} from '../../src/components/Editor/sourceCommands';
import {
  renderMarkdownPreview,
  calloutKinds,
  calloutMarkdown,
  tiptapHtmlToMarkdown,
  markdownToTiptapHtml,
} from '../../src/lib/markdownCodec';
import { availableRelease, feedbackUrl } from '../../src/lib/releases';

describe('Studio release notice and feedback', () => {
  it.each([
    ['v2.9.9', '2.10.0', 'v2.10.0'],
    ['2.5.0', 'v2.5.1', 'v2.5.1'],
    ['v2.5.0-beta.3', 'v2.5.0', 'v2.5.0'],
    ['v2.5.0', '2.5.0', null],
    ['2.5.0', '2.4.10', null],
    ['2.5.0', 'v2.6.0-rc.1', null],
    ['dev', 'v2.5.1', null],
    ['v2.5.0', 'bad/tag', null],
  ])('compares %s to %s', (current, latest, expected) => {
    expect(availableRelease(current, latest)).toBe(expected);
  });

  it('uses the two issue forms and only supplies version and a generic editor title', () => {
    const bug = new URL(feedbackUrl('bug', 'v2.5.0', true));
    expect(bug.pathname).toBe('/Mereithhh/vanblog/issues/new');
    expect(Object.fromEntries(bug.searchParams)).toEqual({
      template: 'bug-report.yml',
      version: 'v2.5.0',
      title: '[问题反馈]: [Editor] ',
    });
    expect(new URL(feedbackUrl('idea', 'v2.5.0', false)).searchParams.get('template')).toBe(
      'reature-request.yml',
    );
  });
});

describe('Markdown toolbar', () => {
  it('formats exactly the selected occurrence and keeps it selected for toggling', () => {
    const state = EditorState.create({ doc: '重复 重复', selection: { anchor: 5, head: 3 } });
    const bold = state.update(formatMarkdown(state, 'bold')).state;
    expect(bold.doc.toString()).toBe('重复 **重复**');
    expect(bold.sliceDoc(bold.selection.main.from, bold.selection.main.to)).toBe('重复');
    expect(bold.update(formatMarkdown(bold, 'bold')).newDoc.toString()).toBe('重复 重复');
  });

  it('puts the insertion point inside empty marks without adding sample copy', () => {
    const state = EditorState.create({ doc: 'A' });
    const code = state.update(formatMarkdown(state, 'code')).state;
    expect(code.doc.toString()).toBe('``A');
    expect(code.selection.main.head).toBe(1);
  });

  it('uses whole selected lines while leaving the next line intact', () => {
    const state = EditorState.create({ doc: '甲\n乙\n丙', selection: { anchor: 0, head: 4 } });
    const list = state.update(formatMarkdown(state, 'ordered')).state;
    expect(list.doc.toString()).toBe('1. 甲\n2. 乙\n丙');
    expect(list.update(formatMarkdown(list, 'ordered')).newDoc.toString()).toBe('甲\n乙\n丙');
  });

  it('selects the link destination and preserves the selected text as its label', () => {
    const state = EditorState.create({ doc: '标签', selection: { anchor: 0, head: 2 } });
    const link = state.update(formatMarkdown(state, 'link')).state;
    expect(link.doc.toString()).toBe('[标签](https://)');
    expect(link.sliceDoc(link.selection.main.from, link.selection.main.to)).toBe('https://');
  });

  it('renders VanBlog callouts without interpreting examples inside fences', () => {
    const html = renderMarkdownPreview(
      ':::tip{title="test"}\n**正文**\n:::\n\n```md\n:::tip\nexample\n:::\n<!-- more -->\n```',
    );
    expect(html.match(/vb-callout/g)).toHaveLength(1);
    expect(html).toContain('data-title="test"');
    expect(html).toContain('<strong>正文</strong>');
    expect(html).not.toContain('vb-more-divider');
  });

  it.each([0, 1, 4, 18, 19, 20, 21])('moves a divider to offset %i without losing any prose', (anchor) => {
    const state = EditorState.create({ doc: '甲乙\n\n<!-- more -->\n\n丙丁', selection: { anchor } });
    const out = state.update(formatMarkdown(state, 'more')).state;
    expect(out.doc.toString().match(/<!-- more -->/g)).toHaveLength(1);
    expect(out.doc.toString().replace(/<!-- more -->|\n/g, '')).toBe('甲乙丙丁');
    expect(out.selection.main.to).toBeLessThanOrEqual(out.doc.length);
  });

  it('moves only the comment when link definitions precede it', () => {
    const ref = '[docs]: https://example.com';
    const doc = ref + '\n\n## 标题\n\n[参阅][docs]\n\n<!-- more -->\n\n正文';
    const state = EditorState.create({ doc, selection: { anchor: doc.length } });
    const next = state.update(formatMarkdown(state, 'more')).newDoc.toString();
    expect(next).toBe(ref + '\n\n## 标题\n\n[参阅][docs]\n\n正文\n\n<!-- more -->\n\n');
    expect(documentOutline(doc)[0].pos).toBe(doc.indexOf('##'));
  });

  it('preserves fenced examples when generating a summary', () => {
    const sample = '\x60\x60\x60md\n<!-- more -->\n\x60\x60\x60';
    const out = withSummary(sample + '\n\n<!-- more -->\n\n正文', '新摘要');
    expect(out).toContain('新摘要\n\n<!-- more -->\n\n' + sample);
    expect(out).toContain('正文');
    expect(out.match(/<!-- more -->/g)).toHaveLength(2);
  });

  it('renders real formulas without rewriting Markdown examples, code spans or links', () => {
    const sample = '~~~md\n$$\nx^2\n$$\n$a$\n~~~';
    const html = renderMarkdownPreview(
      [sample, '\x60$b$\x60', '$c$', '$$\nd\n$$', '[价格](/$x$)'].join('\n\n'),
    );
    expect(html.match(/vb-katex-inline/g)).toHaveLength(1);
    expect(html.match(/vb-katex-block/g)).toHaveLength(1);
    expect(html).toContain('<code>$b$</code>');
    expect(html).toContain('href="/$x$"');
    expect(tiptapHtmlToMarkdown(markdownToTiptapHtml(sample))).toContain('$$\nx^2\n$$\n$a$');
    const math = '$$\nx^2 + y^2\n$$';
    expect(tiptapHtmlToMarkdown(markdownToTiptapHtml(math))).toBe(math);
  });

  it('keeps nested tasks and ordered list starts across modes', () => {
    const markdown = '4. 四\n5. 五\n\n- [x] 甲\n  - [ ] 乙';
    const out = tiptapHtmlToMarkdown(markdownToTiptapHtml(markdown));
    expect(out).toMatch(/^4\.\s+四\n5\.\s+五/);
    expect(out).toContain('- [x] 甲\n  - [ ] 乙');
  });

  it('only captions a standalone image with an explicit title in the preview', () => {
    const html = renderMarkdownPreview('![图](/a.jpg "河畔")\n\n[![链接](/b.jpg "链接")](/about)');
    expect(html.match(/<figure>/g)).toHaveLength(1);
    expect(html).toContain('<figcaption>河畔</figcaption>');
  });

  it('keeps references and definitions when editing an article with footnotes', () => {
    const md = '多拍几张[^1]。\n\n[^1]: 每一季的**日出**时间不同。';
    const preview = renderMarkdownPreview(md);
    expect(preview).toContain('href="#vb-note-1"');
    expect(preview).toContain('id="vb-note-1"');
    expect(tiptapHtmlToMarkdown(markdownToTiptapHtml(md))).toBe(md);
  });

  it('ignores example markers when checking whether a draft has an excerpt', () => {
    const sample = '~~~md\n<!-- more -->\n~~~\n\n示例 \x60<!-- more -->\x60';
    expect(hasPublishDivider(sample)).toBe(false);
    expect(hasPublishDivider(sample + '<!-- more -->下文')).toBe(true);
    expect(hasPublishDivider(sample + '\r\n\r\n<!-- more -->\r\n\r\n正文')).toBe(true);
  });

  it.each(calloutKinds)('keeps %s titles and body text after a round trip', (kind) => {
    const markdown = calloutMarkdown(kind, '标题 & 测试', '**重点**');
    expect(tiptapHtmlToMarkdown(markdownToTiptapHtml(markdown))).toBe(markdown);
  });

  it('excludes fenced headings and preserves separate positions for duplicate titles', () => {
    const doc = '## 相同\n\n```md\n# 代码里的标题\n```\n\n## 相同';
    expect(documentOutline(doc)).toEqual([
      { title: '相同', level: 2, pos: 0 },
      { title: '相同', level: 2, pos: doc.lastIndexOf('##') },
    ]);
  });
});
