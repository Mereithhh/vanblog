import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

test.describe('07 - WebMCP, Full-Stack GEO & SEO, JSON-LD, Markdown Negotiation & v2.0 Theme', () => {
  test('verifies /llms.txt, /llms-full.txt, /feed.json, /post/:slug.md & Accept: text/markdown (and blocks private posts)', async ({
    request,
  }) => {
    const token = await getAdminToken(request);

    // 1. /llms.txt
    const llmsRes = await request.get('/llms.txt');
    expect(llmsRes.status()).toBe(200);
    expect(llmsRes.headers()['content-type']).toContain('text/plain');
    const llmsTxt = await llmsRes.text();
    expect(llmsTxt).toContain('# VanBlog E2E 测试站');
    expect(llmsTxt).toContain('/post/vanblog-v1-arch.md');
    expect(llmsTxt).not.toContain('机密文章');

    // 2. /llms-full.txt
    const llmsFullRes = await request.get('/llms-full.txt');
    expect(llmsFullRes.status()).toBe(200);
    const llmsFull = await llmsFullRes.text();
    expect(llmsFull).toContain('VanBlog v1.0 架构解析');
    expect(llmsFull).not.toContain('SUPER_SECRET_CONTENT_999');

    // 3. /feed.json (JSON Feed v1.1)
    const feedRes = await request.get('/feed.json');
    expect(feedRes.status()).toBe(200);
    const feed = await feedRes.json();
    expect(feed.version).toBe('https://jsonfeed.org/version/1.1');
    expect(Array.isArray(feed.items)).toBe(true);
    expect(feed.items.some((i: any) => i.title === 'VanBlog v1.0 架构解析')).toBe(true);
    expect(feed.items.some((i: any) => i.title === '机密文章')).toBe(false);

    // 4. /post/:slug.md returns YAML front matter + canonical + noindex
    const mdRes = await request.get('/post/vanblog-v1-arch.md');
    expect(mdRes.status()).toBe(200);
    expect(mdRes.headers()['content-type']).toContain('text/markdown');
    expect(mdRes.headers()['x-robots-tag']).toContain('noindex');
    expect(mdRes.headers()['link']).toContain('rel="canonical"');
    const mdText = await mdRes.text();
    expect(mdText).toContain('---');
    expect(mdText).toContain('title: "VanBlog v1.0 架构解析"');
    expect(mdText).toContain('Drizzle SQLite');

    // 5. Accept: text/markdown content negotiation on /post/:slug
    const negRes = await request.get('/post/vanblog-v1-arch', {
      headers: { Accept: 'text/markdown, text/plain;q=0.9' },
    });
    expect(negRes.status()).toBe(200);
    expect(negRes.headers()['content-type']).toContain('text/markdown');
    const negText = await negRes.text();
    expect(negText).toContain('VanBlog v1.0 架构解析');

    // 6. AI Crawler robots.txt policy preset (search_only)
    await request.put('/api/admin/meta/site', {
      headers: { token },
      data: { aiCrawlerPolicy: 'search_only' },
    });
    const robotsRes = await request.get('/robots.txt');
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain('User-agent: OAI-SearchBot');
    expect(robotsTxt).toContain('User-agent: GPTBot');
    expect(robotsTxt).toContain('Disallow: /');

    // Reset back to allow_all
    await request.put('/api/admin/meta/site', {
      headers: { token },
      data: { aiCrawlerPolicy: 'allow_all' },
    });
  });

  test('verifies SSR JSON-LD (WebSite/Person/BlogPosting/BreadcrumbList/FAQPage) and alternate markdown link', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    // Create article with explicit FAQ section so FAQPage JSON-LD is generated
    const faqRes = await request.post('/api/admin/article', {
      headers: { token },
      data: {
        title: 'VanBlog v2.0 GEO 与 WebMCP 深度解析',
        content: [
          'VanBlog v2.0 原生面向 AI 引擎与浏览器代理进行了全栈架构升级。',
          '',
          '<!-- more -->',
          '',
          '## 常见问题 (FAQ)',
          '',
          '### VanBlog v2.0 是否支持 WebMCP？',
          '是的，VanBlog v2.0 完整兼容 W3C WebMCP 规范，前后台均自动注册工具。',
          '',
          '### 升级 v2.0 会改变老站前台样式吗？',
          '不会，已有站点 100% 保留原有激活主题。',
        ].join('\n'),
        category: '技术分享',
        tags: ['GEO', 'WebMCP'],
        pathname: 'vanblog-v2-geo-webmcp',
      },
    });
    expect(faqRes.ok()).toBeTruthy();
    await request.get('/api/revalidate?path=/');
    await request.get('/api/revalidate?path=/post/vanblog-v2-geo-webmcp');

    // Check homepage SSR JSON-LD
    await page.goto('/');
    const siteJsonLdRaw = await page.locator('#vanblog-ssr-website-jsonld').textContent();
    expect(siteJsonLdRaw).toBeTruthy();
    const siteJsonLd = JSON.parse(siteJsonLdRaw || '{}');
    const siteTypes = (siteJsonLd['@graph'] || []).map((n: any) => n['@type']);
    expect(siteTypes).toEqual(expect.arrayContaining(['WebSite', 'Person']));
    await expect(page.locator('link[rel="alternate"][type="application/feed+json"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][href="/llms.txt"]')).toHaveCount(1);

    // Check article SSR JSON-LD + alternate markdown link
    await page.goto('/post/vanblog-v2-geo-webmcp');
    const artJsonLdRaw = await page.locator('#vanblog-ssr-article-jsonld').textContent();
    expect(artJsonLdRaw).toBeTruthy();
    const artJsonLd = JSON.parse(artJsonLdRaw || '{}');
    const artTypes = (artJsonLd['@graph'] || []).map((n: any) => n['@type']);
    expect(artTypes).toEqual(
      expect.arrayContaining(['BlogPosting', 'BreadcrumbList', 'FAQPage']),
    );
    await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
      'href',
      /\/post\/vanblog-v2-geo-webmcp\.md/,
    );
  });

  test('verifies Browser WebMCP tools on both Storefront & Admin (document.modelContext + declarative form)', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    // Inject mock W3C/Chrome WebMCP document.modelContext runtime
    await page.addInitScript(() => {
      const registry = new Map<string, any>();
      (window as any).__WEBMCP_REGISTRY__ = registry;
      Object.defineProperty(document, 'modelContext', {
        configurable: true,
        value: {
          registerTool: async (def: any) => {
            registry.set(def.name, def);
          },
          unregisterTool: async (name: string) => {
            registry.delete(name);
          },
        },
      });
    });

    // 1. Storefront WebMCP registration + live execution + declarative comment form
    await page.goto('/post/vanblog-v2-geo-webmcp');
    await page.waitForTimeout(800);

    const storefrontTools = await page.evaluate(() =>
      Array.from((window as any).__WEBMCP_REGISTRY__.keys()),
    );
    expect(storefrontTools).toEqual(
      expect.arrayContaining([
        'search_posts',
        'get_current_post_markdown',
        'list_categories_and_tags',
        'switch_site_locale',
        'toggle_theme_mode',
        'post_comment',
      ]),
    );

    // Execute get_current_post_markdown tool directly!
    const mdToolResult = await page.evaluate(async () => {
      const tool = (window as any).__WEBMCP_REGISTRY__.get('get_current_post_markdown');
      return await tool.execute({});
    });
    expect(mdToolResult?.content?.[0]?.text).toContain('VanBlog v2.0 GEO 与 WebMCP 深度解析');

    // Verify declarative WebMCP attributes on native comment form
    await expect(page.locator('form[toolname="post_comment"]')).toBeAttached({ timeout: 10000 });

    // 2. Admin WebMCP registration + Settings AI & MCP status card
    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
      window.localStorage.setItem('vanblog_admin_locale', 'zh-CN');
    }, token);

    await page.goto('/admin/site/setting?tab=ai');
    await expect(page.locator('[data-testid="webmcp-status-card"]')).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator('[data-testid="webmcp-status-card"]')).toContainText(
      'create_or_update_draft',
    );
    await expect(page.locator('[data-testid="webmcp-status-card"]')).toContainText(
      'moderate_pending_comments',
    );

    const adminTools = await page.evaluate(() =>
      Array.from((window as any).__WEBMCP_REGISTRY__.keys()),
    );
    expect(adminTools).toEqual(
      expect.arrayContaining([
        'create_or_update_draft',
        'publish_article',
        'moderate_pending_comments',
        'switch_theme',
        'toggle_plugin',
        'trigger_backup',
      ]),
    );

    // Execute trigger_backup tool via Admin WebMCP!
    const backupToolRes = await page.evaluate(async () => {
      const tool = (window as any).__WEBMCP_REGISTRY__.get('trigger_backup');
      return await tool.execute({});
    });
    const backupPayload = JSON.parse(backupToolRes?.content?.[0]?.text || '{}');
    expect(backupPayload.ok).toBe(true);
    expect(backupPayload.bytes).toBeGreaterThan(100);

    // Verify Command Palette (⌘K) opens cleanly
    await page.keyboard.press(await page.evaluate(() => /Mac/.test(navigator.platform) ? 'Meta+k' : 'Control+k'));
    await expect(page.locator('[data-testid="command-palette"]')).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');

    expect(pageErrors).toEqual([]);
  });
});
