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
      labelZh: '标题清晰且长度适中 (6–68 字)',
      labelEn: 'Clear title length (6–68 chars)',
      tipZh: '过短缺乏语义，过长在搜索与 AI 卡片中会被截断。',
      tipEn: 'Keep titles concise and descriptive for search & AI snippets.',
    },
    {
      id: 'headings',
      passed: h2Count >= 2,
      weight: 20,
      labelZh: `结构化章节层级 (当前 ${h2Count} 个 H2 / ${h3Count} 个 H3)`,
      labelEn: `Structured headings (${h2Count} H2 / ${h3Count} H3)`,
      tipZh: '至少 2 个 H2 小节有助于 LLM 分块索引与精确引用。',
      tipEn: 'At least 2 H2 headings improve LLM chunking & citations.',
    },
    {
      id: 'depth',
      passed: wordCount >= 200,
      weight: 15,
      labelZh: `正文信息密度充足 (${wordCount} 字)`,
      labelEn: `Sufficient content depth (${wordCount} words)`,
      tipZh: '建议 ≥ 200 字，包含明确结论与可验证事实。',
      tipEn: 'Aim for 200+ words with clear factual statements.',
    },
    {
      id: 'excerpt',
      passed: hasMore || content.trim().split(/\n\n+/)[0]?.length >= 40,
      weight: 15,
      labelZh: '包含导语摘要或 <!-- more --> 截断线',
      labelEn: 'Clear lead summary or <!-- more --> marker',
      tipZh: '首段清晰摘要会直接写入 llms.txt 与 JSON-LD description。',
      tipEn: 'A strong lead paragraph feeds llms.txt & JSON-LD descriptions.',
    },
    {
      id: 'tags',
      passed: tags.length >= 1,
      weight: 10,
      labelZh: `已配置语义标签 (${tags.length} 个)`,
      labelEn: `Semantic tags assigned (${tags.length})`,
      tipZh: '标签会写入 BlogPosting keywords 与站内知识图谱。',
      tipEn: 'Tags populate BlogPosting keywords and archive discovery.',
    },
    {
      id: 'imageAlt',
      passed: missingAlt === 0,
      weight: 10,
      labelZh: images.length ? `图片 alt 描述完整 (${images.length - missingAlt}/${images.length})` : '图片 alt 规范（无缺失）',
      labelEn: images.length ? `Image alt text complete (${images.length - missingAlt}/${images.length})` : 'Image alt text clean',
      tipZh: '为每张图写清 alt 文本，方便搜索引擎与多模态模型理解。',
      tipEn: 'Add descriptive alt text to every Markdown image.',
    },
    {
      id: 'faq',
      passed: hasFaq,
      weight: 10,
      labelZh: '包含 FAQ 问答区块（自动生成 FAQPage Schema）',
      labelEn: 'Includes FAQ section (auto FAQPage JSON-LD)',
      tipZh: '添加 `## FAQ` + `### 问题` 小节可显著提升 AI 引擎引用概率。',
      tipEn: 'Add `## FAQ` with `### Question` headings for FAQPage JSON-LD.',
    },
    {
      id: 'slug',
      passed: Boolean(input.pathname && /^[a-z0-9-_]+$/i.test(input.pathname.trim())),
      weight: 5,
      labelZh: '语义化英文 URL 路径 (pathname)',
      labelEn: 'Clean semantic URL slug (pathname)',
      tipZh: '自定义语义路径如 `vanblog-v2-guide` 对 SEO 与 `.md` 端点更友好。',
      tipEn: 'Custom slugs like `vanblog-v2-guide` improve SEO & `.md` links.',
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
