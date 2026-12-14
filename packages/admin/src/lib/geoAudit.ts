import { countMarkdownWords } from './utils';

export interface GeoAuditItem {
  id: string;
  passed: boolean;
  weight: number;
  labelZh: string;
  labelEn: string;
  tipZh: string;
  tipEn: string;
}

export interface GeoAuditReport {
  score: number;
  grade: 'A' | 'B' | 'C';
  wordCount: number;
  headingCount: number;
  items: GeoAuditItem[];
}

export function auditArticleGeo(input: {
  title: string;
  content: string;
  tags?: string[];
  cover?: string;
  pathname?: string;
}): GeoAuditReport {
  const title = String(input.title || '').trim();
  const content = String(input.content || '');
  const tags = Array.isArray(input.tags) ? input.tags.filter(Boolean) : [];
  const wordCount = countMarkdownWords(content);
  const h2Count = (content.match(/^##\s+.+/gm) || []).length;
  const h3Count = (content.match(/^###\s+.+/gm) || []).length;
  const hasMore = /<!--\s*more\s*-->/i.test(content);
  const hasFaq = /^##\s+(?:FAQ|常见问题|Q&A|Frequently Asked Questions)\s*$/im.test(content);
  const images = Array.from(content.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g));
  const missingAlt = images.filter((m) => !m[1].trim()).length;

  const items: GeoAuditItem[] = [
    {
      id: 'title',
      passed: title.length >= 6 && title.length <= 68,
      weight: 15,
      labelZh: '标题长度（6–68 字）',
      labelEn: 'Title length (6–68 characters)',
      tipZh: '用一句话点明文章内容。标题太长，搜索结果可能显示不全。',
      tipEn: 'Use a descriptive title that fits on a search results page.',
    },
    {
      id: 'headings',
      passed: h2Count >= 2,
      weight: 20,
      labelZh: `二级标题 ${h2Count} 个，三级标题 ${h3Count} 个`,
      labelEn: `Headings (${h2Count} H2, ${h3Count} H3)`,
      tipZh: '长文可以用两个或更多二级标题分节，方便读者查找。',
      tipEn: 'For longer posts, use two or more level-two headings to help readers skim.',
    },
    {
      id: 'depth',
      passed: wordCount >= 200,
      weight: 15,
      labelZh: `正文长度（${wordCount} 字）`,
      labelEn: `Post length (${wordCount} words)`,
      tipZh: '长文建议至少写 200 字。短消息可以忽略这条建议。',
      tipEn: 'Aim for 200 words for a longer piece. Short notes can be shorter.',
    },
    {
      id: 'excerpt',
      passed: hasMore || content.trim().split(/\n\n+/)[0]?.length >= 40,
      weight: 15,
      labelZh: '首页摘要',
      labelEn: 'Homepage excerpt',
      tipZh: '首段写满 40 字，或用「more」指定首页显示到哪里。',
      tipEn: 'Write a lead of at least 40 characters or use “more” to end the excerpt.',
    },
    {
      id: 'tags',
      passed: tags.length >= 1,
      weight: 10,
      labelZh: `文章标签（${tags.length} 个）`,
      labelEn: `Tags (${tags.length})`,
      tipZh: '添加一个主题标签，读者就能找到相关文章。',
      tipEn: 'Add a tag so readers can find related posts.',
    },
    {
      id: 'imageAlt',
      passed: missingAlt === 0,
      weight: 10,
      labelZh: images.length ? `图片说明（${images.length - missingAlt}/${images.length}）` : '没有插图',
      labelEn: images.length ? `Image descriptions (${images.length - missingAlt}/${images.length})` : 'No images',
      tipZh: '在图片的方括号内描述画面，让看不到图片的读者也能理解。',
      tipEn: 'Describe the image between the square brackets for readers who cannot see it.',
    },
    {
      id: 'faq',
      passed: hasFaq,
      weight: 10,
      labelZh: '常见问题',
      labelEn: 'Frequently asked questions',
      tipZh: '如果读者经常问同样的问题，可以加一个「常见问题」小节。',
      tipEn: 'If readers often ask the same questions, add a section titled “FAQ”.',
    },
    {
      id: 'slug',
      passed: Boolean(input.pathname && /^[a-z0-9-_]+$/i.test(input.pathname.trim())),
      weight: 5,
      labelZh: '自定义文章网址',
      labelEn: 'Custom post URL',
      tipZh: '用字母、数字、短横线或下划线起个好记的名字，例如 river-walk。',
      tipEn: 'Try a short name like river-walk. Use letters, numbers, hyphens or underscores.',
    },
  ];

  const score = items.reduce((acc, item) => acc + (item.passed ? item.weight : 0), 0);
  const grade: 'A' | 'B' | 'C' = score >= 80 ? 'A' : score >= 55 ? 'B' : 'C';
  return {
    score,
    grade,
    wordCount,
    headingCount: h2Count + h3Count,
    items,
  };
}
