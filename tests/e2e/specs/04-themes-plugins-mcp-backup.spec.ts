import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

test.describe('04 - Themes, Plugins, MCP Server, SEO & Backup/Restore', () => {
  test('switches themes and manages plugins via Admin UI', async ({ page, request }) => {
    const token = await getAdminToken(request);
    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
    }, token);

    // Visit Theme Management page
    await page.goto('/admin/site/theme');
    await expect(page.locator('body')).toContainText('VanBlog Studio', { timeout: 15000 });
    await expect(page.locator('[data-theme-preview="default"], [data-theme-preview="nordic-calm"], [data-theme-preview="fluid-glass"], [data-theme-preview="midnight-ocean"]')).toHaveCount(0);
    await expect(page.locator('body')).toContainText('书卷阅读');

    await page.getByRole('button', { name: '动态', exact: true }).click();
    await expect(page.locator('[data-theme-preview]')).toHaveCount(6);
    await page.getByRole('button', { name: '全部', exact: true }).click();
    const preview = page.locator('[data-theme-preview="research-folio"]');
    await preview.scrollIntoViewIfNeeded();
    await expect.poll(() => preview.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1440);
    await expect(preview.locator('..')).toHaveAttribute('href', /preview=research-folio$/);
    const dark = page.getByTestId('theme-preview-dark');
    const original = await preview.getAttribute('src');
    await dark.click();
    await expect(preview).not.toHaveAttribute('src', original!);
    await preview.scrollIntoViewIfNeeded();
    await expect.poll(() => preview.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1440);
    await dark.click();
    await expect(preview).toHaveAttribute('src', original!);

    // Activate editorial-serif via API, verify public active theme payload, then restore default
    const actRes = await request.post('/api/admin/theme/editorial-serif/activate', { headers: { token } });
    expect(actRes.ok()).toBeTruthy();

    const pubThemeRes = await request.get('/api/public/theme/active');
    const pubTheme = (await pubThemeRes.json()).data;
    expect(pubTheme.themeId).toBe('editorial-serif');
    expect(pubTheme.compiledCss).toContain('#faf7f2');

    const restored = await request.post('/api/admin/theme/vanblog-v2/activate', { headers: { token } });
    expect(restored.ok()).toBeTruthy();

    // Visit Plugin Management page
    await page.goto('/admin/site/plugin');
    await expect(page.locator('body')).toContainText('给搜索引擎的文章信息', { timeout: 15000 });
    await expect(page.locator('body')).toContainText('定时备份');
  });

  test('retains bundled motion themes with an older registry and honors the site motion switch', async ({ page, request }) => {
    const token = await getAdminToken(request);
    await page.addInitScript(value => localStorage.setItem('token', value), token);
    await page.route('https://vanblog.mereith.com/marketplace/themes.json', route => route.fulfill({
      json: { themes: [{ themeId: 'fluid-glass', builtin: true, name: 'Fluid Glass' }] },
    }));
    const activate = async (id: string) => {
      const response = await request.post('/api/admin/theme/' + id + '/activate', { headers: { token } });
      expect(response.ok()).toBeTruthy();
      await request.get('/api/revalidate?path=/');
    };
    const configure = async (enabled: boolean) => {
      await page.goto('/admin/site/theme');
      await page.locator('[data-edit-theme="paper-harbor"]').click();
      const checkbox = page.getByRole('checkbox', { name: /首页动效/ });
      await expect(checkbox).toHaveJSProperty('checked', !enabled);
      await checkbox.setChecked(enabled);
      await page.getByTestId('save-theme').click();
      await expect(checkbox).toHaveCount(0);
    };

    await page.goto('/admin/site/theme');
    await Promise.all([
      page.waitForResponse('https://vanblog.mereith.com/marketplace/themes.json'),
      page.getByRole('tab', { name: '官方主题市场' }).click(),
    ]);
    await page.getByRole('button', { name: '动态', exact: true }).click();
    await expect(page.locator('[data-theme-preview]')).toHaveCount(6);
    try {
      await configure(false);
      await activate('paper-harbor');
      await page.goto('/');
      const journal = page.locator('.motion-journal[data-ready]');
      await expect(journal).toHaveAttribute('data-static', 'true');
      await expect(journal.locator('[data-toggle-motion]')).toBeHidden();
      await expect(journal.locator('article h2 a').first()).toBeVisible();
      await configure(true);
    } finally {
      await activate('vanblog-v2');
    }
  });

  test('operates VanBlog end-to-end via MCP Server JSON-RPC 2.0 protocol', async ({ page, request }) => {
    const token = await getAdminToken(request);

    // Create dedicated API Token for MCP client
    const createTokRes = await request.post('/api/admin/token', {
      headers: { token },
      data: { name: 'mcp-e2e-agent' },
    });
    expect(createTokRes.ok()).toBeTruthy();
    const listTokRes = await request.get('/api/admin/token', { headers: { token } });
    const tokens = (await listTokRes.json()).data || [];
    const apiToken = tokens.find((t: any) => t.name === 'mcp-e2e-agent')?.token;
    expect(apiToken).toBeTruthy();

    const mcpHeaders = {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    };

    // 1. initialize
    const initRes = await request.post('/api/mcp', {
      headers: mcpHeaders,
      data: {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', clientInfo: { name: 'playwright-agent', version: '1.0' } },
      },
    });
    expect(initRes.status()).toBe(200);
    const initJson = await initRes.json();
    expect(initJson.result?.serverInfo?.name).toBe('vanblog-mcp-server');

    // 2. tools/list
    const toolsRes = await request.post('/api/mcp', {
      headers: mcpHeaders,
      data: { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    });
    const toolsJson = await toolsRes.json();
    expect(toolsJson.result.tools.length).toBeGreaterThanOrEqual(20);

    // 3. tools/call -> create_article directly from AI Agent
    const createRes = await request.post('/api/mcp', {
      headers: mcpHeaders,
      data: {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'create_article',
          arguments: {
            title: 'AI Agent 通过 MCP 自动发布的文章',
            content: '本文由 MCP Server `create_article` 工具直接写入 SQLite 并发布。',
            category: 'AI 自动化',
            tags: ['MCP', 'Agent'],
            pathname: 'mcp-agent-post',
          },
        },
      },
    });
    const createJson = await createRes.json();
    const createdArticle = JSON.parse(createJson.result.content[0].text);
    expect(createdArticle.id).toBeTruthy();

    // 4. Verify the MCP-published article is live in headless browser!
    await page.goto('/post/mcp-agent-post');
    await expect(page.locator('body')).toContainText('AI Agent 通过 MCP 自动发布的文章', {
      timeout: 15000,
    });
    await expect(page.locator('body')).toContainText('MCP Server');
  });

  test('verifies dynamic robots.txt, encrypted article protection (#613), and backup export', async ({
    page, request,
  }) => {
    const token = await getAdminToken(request);

    // Default robots.txt
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain('Disallow: /admin/');

    // Encrypted article cannot be unlocked with wrong password (#613)
    const encArtRes = await request.post('/api/admin/article', {
      headers: { token },
      data: {
        title: '机密文章',
        content: '## Locked heading\n\nSUPER_SECRET_CONTENT_999',
        category: '技术分享',
        private: true,
        password: 'correct-password',
      },
    });
    const encArt = (await encArtRes.json()).data;

    const wrongUnlock = await request.post(`/api/public/article/${encArt.id}`, {
      data: { password: 'wrong-password' },
    });
    const wrongText = await wrongUnlock.text();
    expect(wrongText).not.toContain('SUPER_SECRET_CONTENT_999');

    const rightUnlock = await request.post(`/api/public/article/${encArt.id}`, {
      data: { password: 'correct-password' },
    });
    const rightText = await rightUnlock.text();
    expect(rightText).toContain('SUPER_SECRET_CONTENT_999');

    const protectedPath = '/post/' + encArt.id;
    await request.get('/api/revalidate', { params: { path: protectedPath } });
    const html = await (await request.get(protectedPath)).text();
    expect(html).not.toMatch(/SUPER_SECRET_CONTENT_999|Locked heading|vanblog-ssr-article-jsonld/);
    await page.goto(protectedPath);
    const password = page.locator('.post-content input[type="password"]');
    await password.fill('correct-password');
    await password.press('Enter');
    await expect(page.locator('.post-content .markdown-body').first()).toContainText('SUPER_SECRET_CONTENT_999');
    await expect(page.locator('#toc-container .title-anchor')).toHaveText('Locked heading');
    await page.reload();
    await expect(password).toBeVisible();
    await expect(page.locator('#toc-container')).toHaveCount(0);

    // Full backup export includes articles AND comments
    const backupRes = await request.get('/api/admin/backup/export', { headers: { token } });
    expect(backupRes.status()).toBe(200);
    const backupJson = await backupRes.json();
    expect(Array.isArray(backupJson.articles)).toBe(true);
    expect(Array.isArray(backupJson.comments)).toBe(true);
    expect(backupJson.comments.length).toBeGreaterThanOrEqual(2);
  });
});
