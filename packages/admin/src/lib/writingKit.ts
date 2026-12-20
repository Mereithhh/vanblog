import { marked } from 'marked';
import { findDivider } from '../components/Editor/sourceCommands';

export function translator(locale: string) {
  return (zh: string, tw: string, en: string) =>
    locale === 'en' ? en : locale === 'zh-TW' ? tw : zh;
}

export function outlines(locale: string) {
  const tr = translator(locale);
  return [
    [
      tr('写教程', '寫教學', 'Tutorial'),
      tr(
        '要解决的问题|准备工作|操作步骤|如何验证|常见问题',
        '要解決的問題|準備工作|操作步驟|如何驗證|常見問題',
        'The problem|Before you start|Steps|Check the result|Troubleshooting',
      ),
    ],
    [
      tr('做复盘', '做回顧', 'Retrospective'),
      tr(
        '当时的目标|实际结果|关键转折|下次会怎么做',
        '當時的目標|實際結果|關鍵轉折|下次會怎麼做',
        'Goal|What happened|Turning points|What I would change',
      ),
    ],
    [
      tr('记生活', '記生活', 'Journal'),
      tr(
        '那一天|记住的细节|现在的感受',
        '那一天|記住的細節|現在的感受',
        'That day|Details worth remembering|How I feel now',
      ),
    ],
  ].map(([name, sections]) => ({
    name,
    body:
      sections
        .split('|')
        .map((line) => '## ' + line)
        .join('\n\n') + '\n\n',
  }));
}

export function inspectWriting(source: string) {
  const markdown = source.replace(/\r\n?/g, '\n');
  const tokens = marked.lexer(markdown);
  const issues: { kind: 'image' | 'link' | 'heading'; text: string }[] = [];
  let headings = 0,
    depth = 1;
  marked.walkTokens(tokens, (token) => {
    if (token.type === 'heading') {
      if (token.depth > depth + 1) issues.push({ kind: 'heading', text: token.text });
      depth = token.depth;
      headings++;
    }
    if (token.type === 'image' && !token.text.trim())
      issues.push({ kind: 'image', text: token.href.split('?')[0].split('/').pop() || '' });
    if (
      (token.type === 'link' || token.type === 'image') &&
      /^(?:#|https?:\/\/)?$/i.test(token.href.trim())
    )
      issues.push({ kind: 'link', text: token.text });
  });
  const divider = findDivider(markdown);
  const first = tokens.find((t) => t.type !== 'space');
  let suggested = '';
  if (
    !divider &&
    first?.type === 'paragraph' &&
    !first.raw.startsWith(':::') &&
    markdown.startsWith(first.raw)
  ) {
    const end = first.raw.trimEnd().length;
    if (markdown.slice(end).trim())
      suggested = markdown.slice(0, end) + '\n\n<!-- more -->' + markdown.slice(end);
  }
  return {
    issues,
    headings,
    suggested,
    excerpt: divider
      ? markdown.slice(0, divider.from)
      : first?.type === 'paragraph'
        ? first.raw
        : '',
  };
}

export const tasks = {
  polish: [
    '润色，保留原意和个人语气',
    '潤飾，保留原意和個人語氣',
    'Polish while keeping my meaning and voice',
  ],
  fix_grammar: ['修正错别字和语法', '修正錯字和語法', 'Fix spelling and grammar'],
  expand: [
    '补充解释，不编造事实',
    '補充說明，不編造事實',
    'Expand explanations without inventing facts',
  ],
  concise: ['精简重复表达', '精簡重複表達', 'Remove repetition'],
  summary: ['写一段简短导语', '寫一段簡短導言', 'Write a short introduction'],
  tags: ['推荐文章标签', '推薦文章標籤', 'Suggest tags'],
  title: ['推荐文章标题', '推薦文章標題', 'Suggest a title'],
  translate_en: ['翻译成英文', '翻譯成英文', 'Translate to English'],
  translate_zh: ['翻译成中文', '翻譯成中文', 'Translate to Chinese'],
  custom: ['按补充要求修改', '依補充要求修改', 'Follow my instructions'],
} as const;

export function taskLabel(action: string, locale: string) {
  const task = tasks[action as keyof typeof tasks] || tasks.polish;
  return translator(locale)(task[0], task[1], task[2]);
}

export function writingPrompt(action: string, source: string, instruction: string, locale: string) {
  const tr = translator(locale);
  const format = ['summary', 'tags', 'title'].includes(action)
    ? tr('只返回结果。', '只回傳結果。', 'Return only the result.')
    : tr(
        '保留 Markdown 格式、链接、代码和摘要分隔线，只返回修改后的正文。',
        '保留 Markdown 格式、連結、程式碼和摘要分隔線，只回傳修改後的正文。',
        'Keep Markdown, links, code and excerpt markers intact. Return only the revised text.',
      );
  return [taskLabel(action, locale), instruction.trim(), format, '---', source]
    .filter(Boolean)
    .join('\n\n');
}
