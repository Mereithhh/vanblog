import type { EditorState, TransactionSpec } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { marked } from 'marked';
import { calloutMarkdown, type CalloutKind } from '../../lib/markdownCodec';

const marks = { bold: '**', italic: '*', strike: '~~', code: '`' };
const prefixes = { heading: '## ', bullet: '- ', ordered: '1. ', quote: '> ' };
export type Format = keyof typeof marks | keyof typeof prefixes | 'link' | 'fence' | 'more';

export function formatMarkdown(state: EditorState, action: Format): TransactionSpec {
  const { from, to } = state.selection.main;
  const { doc } = state;
  const selected = doc.sliceString(from, to);
  const change = (start: number, end: number, insert: string, anchor: number, head = anchor) => ({
    changes: { from: start, to: end, insert },
    selection: { anchor, head },
    scrollIntoView: true,
  });

  if (action in marks) {
    const mark = marks[action as keyof typeof marks];
    const n = mark.length;
    const wrapped =
      from >= n && doc.sliceString(from - n, from) === mark && doc.sliceString(to, to + n) === mark;
    if (wrapped) return change(from - n, to + n, selected, from - n, to - n);
    if (selected.length >= 2 * n && selected.startsWith(mark) && selected.endsWith(mark)) {
      return change(from, to, selected.slice(n, -n), from, to - 2 * n);
    }
    return change(from, to, mark + selected + mark, from + n, to + n);
  }
  if (action === 'link') {
    const url = /^https?:\/\/[^\s]+$/.test(selected);
    const insert = url ? `[](${selected})` : `[${selected}](https://)`;
    return url || !selected
      ? change(from, to, insert, from + 1)
      : change(from, to, insert, to + 3, from + insert.length - 1);
  }
  if (action === 'more') {
    const original = doc.toString();
    const old = findDivider(original);
    if (old && to >= old.from && to <= old.to) {
      return { selection: { anchor: old.from, head: old.to }, scrollIntoView: true };
    }
    // Reuse the surrounding line breaks so repeated moves do not add blank paragraphs.
    const before = original.slice(0, to);
    const after = original.slice(to);
    const leading = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const trailing = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
    const insert = leading + '<!-- more -->' + trailing;
    let cursor = to + insert.length + (2 - trailing.length);
    const changes = [{ from: to, to, insert }];
    if (old) {
      const standalone = old.from === 0 || original[old.from - 1] === '\n';
      const next = standalone ? original.slice(old.to).match(/^\n{0,2}/)[0] : '';
      const end = Math.min(old.to + next.length, old.to <= to ? to : doc.length);
      changes.push({ from: old.from, to: end, insert: '' });
      if (old.from < to) cursor -= end - old.from;
    }
    return { changes, selection: { anchor: cursor }, scrollIntoView: true };
  }
  const start = doc.lineAt(from).from;
  const end = doc.lineAt(to > from && doc.lineAt(to).from === to ? to - 1 : to).to;
  const lines = doc.sliceString(start, end).split('\n');
  if (action === 'fence') {
    const line = lines.join('\n');
    const fence = line.includes('```') ? '~~~~' : '```';
    const offset = start + fence.length + 1;
    return change(start, end, fence + '\n' + line + '\n' + fence, offset, offset + line.length);
  }
  const prefix = prefixes[action as keyof typeof prefixes];
  const pattern = action === 'ordered' ? /^\d+\. / : new RegExp('^' + prefix);
  const remove = lines.every((line) => pattern.test(line));
  const insert = lines
    .map((line, i) => {
      if (remove) return line.replace(pattern, '');
      if (action === 'heading') return prefix + line.replace(/^#{1,6}\s+/, '');
      return (action === 'ordered' ? `${i + 1}. ` : prefix) + line;
    })
    .join('\n');
  const delta = insert.length - (end - start);
  return from === to
    ? change(start, end, insert, Math.max(start, from + delta))
    : change(start, end, insert, start, start + insert.length);
}

export function formatSource(view: EditorView, action: Format) {
  view.dispatch({ ...formatMarkdown(view.state, action), userEvent: 'input.format' });
  view.focus();
  return true;
}

// Marked omits link definitions from the token list, so summing raw lengths
// would locate headings and, more importantly, deletions in the wrong place.
function* sourceBlocks(markdown: string) {
  let cursor = 0;
  for (const token of marked.lexer(markdown)) {
    const pos = markdown.indexOf(token.raw, cursor);
    if (pos === -1) continue;
    cursor = pos + token.raw.length;
    yield { token, pos };
  }
}

export function documentOutline(markdown: string) {
  const items: { pos: number; level: number; title: string }[] = [];
  for (const { token, pos } of sourceBlocks(markdown.replace(/\r\n?/g, '\n'))) {
    if (token.type === 'heading') {
      items.push({ pos, level: token.depth, title: token.text });
    }
  }
  return items;
}

// Keep literal examples in code spans and fences. Older posts can use inline comments.
export function findDivider(markdown: string) {
  for (const { token, pos } of sourceBlocks(markdown)) {
    if (token.type !== 'paragraph' && token.type !== 'html') continue;
    let offset = 0;
    for (const part of token.type === 'paragraph' ? token.tokens : [token]) {
      const start = token.raw.indexOf(part.raw, offset);
      if (start < 0) break;
      offset = start + part.raw.length;
      if (part.type === 'html' && /^<!--\s*more\s*-->$/i.test(part.raw.trim())) {
        const from = pos + start + part.raw.indexOf('<');
        return { from, to: from + part.raw.trim().length };
      }
    }
  }
  return null;
}

// The draft API requires the canonical spelling. A code example alone is not an excerpt.
export function hasPublishDivider(content: string) {
  const markdown = content.replace(/\r\n?/g, '\n');
  const divider = findDivider(markdown);
  return !!divider && markdown.slice(divider.from, divider.to) === '<!-- more -->';
}

export function withSummary(markdown: string, summary: string) {
  markdown = markdown.replace(/\r\n?/g, '\n');
  const old = findDivider(markdown);
  const body = old ? markdown.slice(0, old.from) + markdown.slice(old.to) : markdown;
  return summary.trim() + '\n\n<!-- more -->\n\n' + body.replace(/^\n+/, '');
}

export function insertCallout(view: EditorView, kind: CalloutKind, title: string, placeholder: string) {
  const { from, to } = view.state.selection.main;
  const selected = view.state.sliceDoc(from, to);
  const before = view.state.doc.lineAt(from).from === from ? '' : '\n\n';
  const body = selected || placeholder;
  const insert = before + calloutMarkdown(kind, title, body) + '\n\n';
  const anchor = from + insert.indexOf('\n', before.length) + 1;
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor, head: anchor + body.length },
    scrollIntoView: true,
  });
  view.focus();
}
