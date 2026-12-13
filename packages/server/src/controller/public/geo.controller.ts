import { Controller, Get, Header, HttpException, Param, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ArticleProvider } from 'src/provider/article/article.provider';
import { CategoryProvider } from 'src/provider/category/category.provider';
import { MetaProvider } from 'src/provider/meta/meta.provider';

function normalizeBaseUrl(raw?: string): string {
  return String(raw || '').trim().replace(/\/+$/, '');
}

function makeExcerpt(markdown: string, maxLen = 160): string {
  const plain = String(markdown || '')
    .replace(/<!--\s*more\s*-->/gi, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s+/gm, '')
    .replace(/[*_~>-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= maxLen) return plain;
  return plain.slice(0, maxLen).trim() + '...';
}

function escapeYaml(str: string): string {
  return JSON.stringify(String(str || ''));
}

function formatArticleMarkdown(article: any, siteInfo: any): {
  markdown: string;
  canonicalUrl: string;
} {
  const baseUrl = normalizeBaseUrl(siteInfo?.baseUrl);
  const slug = encodeURIComponent(String(article.pathname || article.id));
  const canonicalUrl = baseUrl ? `${baseUrl}/post/${slug}` : `/post/${slug}`;
  const tags = Array.isArray(article.tags) ? article.tags : [];
  const description = makeExcerpt(article.content || '', 180);

  const fmLines = [
    '---',
    `title: ${escapeYaml(article.title)}`,
    `url: ${escapeYaml(canonicalUrl)}`,
    `author: ${escapeYaml(article.author || siteInfo?.author || 'Mereith')}`,
    `category: ${escapeYaml(article.category || '')}`,
    `tags: [${tags.map((t: string) => escapeYaml(t)).join(', ')}]`,
    `createdAt: ${escapeYaml(article.createdAt ? new Date(article.createdAt).toISOString() : '')}`,
    `updatedAt: ${escapeYaml(article.updatedAt ? new Date(article.updatedAt).toISOString() : '')}`,
  ];
  if (article.cover) {
    fmLines.push(`cover: ${escapeYaml(article.cover)}`);
  }
  if (description) {
    fmLines.push(`description: ${escapeYaml(description)}`);
  }
  fmLines.push('---', '');

  const body = String(article.content || '').replace(/<!--\s*more\s*-->/gi, '').trim();
  return {
    canonicalUrl,
    markdown: `${fmLines.join('\n')}\n# ${article.title}\n\n${body}\n`,
  };
}

@ApiTags('geo')
@Controller()
export class GeoController {
  constructor(
    private readonly articleProvider: ArticleProvider,
    private readonly categoryProvider: CategoryProvider,
    private readonly metaProvider: MetaProvider,
  ) {}

  private async getSafePublicArticles() {
    const all = await this.articleProvider.getAll('public', false, false);
    const cats = (await this.categoryProvider.getAllCategories(true, true).catch(() => [])) as any[];
    const blockedCategories = new Set(
      (cats || [])
        .filter((c: any) => Boolean(c?.hide) || Boolean(c?.private))
        .map((c: any) => c.name),
    );
    return (all || []).filter(
      (a: any) => !a.hidden && !a.private && !blockedCategories.has(a.category),
    );
  }

  @Get('/llms.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=300')
  async getLlmsTxt(): Promise<string> {
    const meta = await this.metaProvider.getAll();
    const siteInfo: any = meta?.siteInfo || {};
    const baseUrl = normalizeBaseUrl(siteInfo.baseUrl);
    const siteName = siteInfo.siteName || 'VanBlog';
    const siteDesc = siteInfo.siteDesc || 'Personal blog powered by VanBlog.';
    const articles = await this.getSafePublicArticles();
    const categories = Array.from(new Set(articles.map((a: any) => a.category).filter(Boolean)));

    const lines: string[] = [
      `# ${siteName}`,
      '',
      `> ${siteDesc}`,
      '',
      '## Machine-Readable Endpoints',
      `- [Full Markdown Corpus](${baseUrl}/llms-full.txt): Complete Markdown dump of all public posts for direct LLM ingestion.`,
      `- [JSON Feed](${baseUrl}/feed.json): Standard JSON Feed v1.1.`,
      `- [RSS Feed](${baseUrl}/feed.xml): RSS 2.0 XML syndication feed.`,
      `- [Sitemap](${baseUrl}/sitemap.xml): XML sitemap for search crawlers.`,
      `- [MCP Endpoint](${baseUrl}/api/mcp): Model Context Protocol endpoint (token-authenticated for admin agents).`,
      '',
    ];

    if (categories.length > 0) {
      lines.push('## Categories');
      for (const cat of categories) {
        const count = articles.filter((a: any) => a.category === cat).length;
        lines.push(`- [${cat}](${baseUrl}/category/${encodeURIComponent(String(cat))}): ${count} public posts`);
      }
      lines.push('');
    }

    lines.push('## Public Articles (Clean Markdown)');
    for (const art of articles) {
      const slug = encodeURIComponent(String(art.pathname || art.id));
      const excerpt = makeExcerpt(art.content || '', 120);
      lines.push(`- [${art.title}](${baseUrl}/post/${slug}.md)${excerpt ? `: ${excerpt}` : ''}`);
    }
    lines.push('');

    return lines.join('\n');
  }

  @Get('/llms-full.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=300')
  async getLlmsFullTxt(): Promise<string> {
    const meta = await this.metaProvider.getAll();
    const siteInfo: any = meta?.siteInfo || {};
    const siteName = siteInfo.siteName || 'VanBlog';
    const siteDesc = siteInfo.siteDesc || '';
    const articles = await this.getSafePublicArticles();

    const chunks: string[] = [`# ${siteName}\n`, siteDesc ? `> ${siteDesc}\n` : ''];
    for (const art of articles.slice(0, 100)) {
      const { markdown } = formatArticleMarkdown(art, siteInfo);
      chunks.push('\n================================================================================\n');
      chunks.push(markdown);
    }
    return chunks.join('\n');
  }

  @Get('/feed.json')
  @Header('Content-Type', 'application/feed+json; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=300')
  async getJsonFeed() {
    const meta = await this.metaProvider.getAll();
    const siteInfo: any = meta?.siteInfo || {};
    const baseUrl = normalizeBaseUrl(siteInfo.baseUrl);
    const articles = await this.getSafePublicArticles();

    return {
      version: 'https://jsonfeed.org/version/1.1',
      title: siteInfo.siteName || 'VanBlog',
      home_page_url: baseUrl ? `${baseUrl}/` : '/',
      feed_url: baseUrl ? `${baseUrl}/feed.json` : '/feed.json',
      description: siteInfo.siteDesc || '',
      language: siteInfo.siteLanguage || 'zh-CN',
      authors: siteInfo.author ? [{ name: siteInfo.author, url: baseUrl || undefined }] : [],
      items: articles.slice(0, 50).map((art: any) => {
        const slug = encodeURIComponent(String(art.pathname || art.id));
        const postUrl = baseUrl ? `${baseUrl}/post/${slug}` : `/post/${slug}`;
        return {
          id: postUrl,
          url: postUrl,
          title: art.title,
          summary: makeExcerpt(art.content || '', 200),
          content_text: String(art.content || '').replace(/<!--\s*more\s*-->/gi, ''),
          date_published: art.createdAt ? new Date(art.createdAt).toISOString() : undefined,
          date_modified: art.updatedAt ? new Date(art.updatedAt).toISOString() : undefined,
          image: art.cover || undefined,
          tags: Array.isArray(art.tags) ? art.tags : [],
          authors: [{ name: art.author || siteInfo.author || 'Mereith' }],
        };
      }),
    };
  }

  private async sendArticleMarkdown(rawSlug: string, res: Response) {
    const cleanId = decodeURIComponent(String(rawSlug || '')).replace(/\.md$/i, '');
    if (!cleanId) {
      throw new HttpException('Article not found', 404);
    }
    const articles = await this.getSafePublicArticles();
    const article = articles.find(
      (a: any) => String(a.pathname || '') === cleanId || String(a.id) === cleanId,
    );
    if (!article) {
      throw new HttpException('Article not found or protected', 404);
    }
    const meta = await this.metaProvider.getAll();
    const { markdown, canonicalUrl } = formatArticleMarkdown(article, meta?.siteInfo || {});
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Link', `<${canonicalUrl}>; rel="canonical"`);
    res.setHeader('X-Robots-Tag', 'noindex, follow');
    res.setHeader('Vary', 'Accept');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(markdown);
  }

  @Get('/post/:slug')
  async getPostMarkdown(@Param('slug') slug: string, @Res() res: Response) {
    return this.sendArticleMarkdown(slug, res);
  }

  @Get('/api/public/article-md/:slug')
  async getApiArticleMarkdown(@Param('slug') slug: string, @Res() res: Response) {
    return this.sendArticleMarkdown(slug, res);
  }
}
