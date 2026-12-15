import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

// Minimal valid 1x1 PNG
const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test.describe('02 - Articles, Image Hosting, AI Polish & Revision History', () => {
  test('uploads valid PNG, rejects fake SVG/HTML upload, and lists in Image Manager', async ({ request }) => {
    const token = await getAdminToken(request);

    // Valid PNG upload
    const okRes = await request.post('/api/admin/img/upload', {
      headers: { token },
      multipart: {
        file: { name: 'e2e-pixel.png', mimeType: 'image/png', buffer: VALID_PNG },
      },
    });
    expect(okRes.status()).toBe(201);
    const okJson = await okRes.json();
    expect(okJson.data?.src).toContain('/static/img/');

    // Reject SVG/HTML masquerading as PNG (PR #614 security check)
    const badRes = await request.post('/api/admin/img/upload', {
      headers: { token },
      multipart: {
        file: {
          name: 'evil.png',
          mimeType: 'image/png',
          buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        },
      },
    });
    expect(badRes.status()).toBe(400);

    // Unused image scan endpoint
    const unusedRes = await request.get('/api/admin/img/unused', { headers: { token } });
    expect(unusedRes.ok()).toBeTruthy();
    const unusedJson = await unusedRes.json();
    expect(unusedJson.data.total).toBeGreaterThanOrEqual(1);
  });

  test('creates article, polishes with AI Agent, checks revision restore, and verifies public render', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    // 1. Configure AI Polish against local mock OpenAI server
    const aiCfgRes = await request.put('/api/admin/ai/setting', {
      headers: { token },
      data: {
        enabled: true,
        baseUrl: 'http://127.0.0.1:3189/v1',
        apiKey: 'sk-e2e-mock-key',
        model: 'gpt-4o-mini',
        temperature: 0.3,
      },
    });
    expect(aiCfgRes.ok()).toBeTruthy();

    const aiTestRes = await request.post('/api/admin/ai/test', {
      headers: { token },
      data: {},
    });
    const aiTestJson = await aiTestRes.json();
    expect(aiTestJson.data?.ok).toBe(true);

    // 2. Create category & article
    await request.post('/api/admin/category', {
      headers: { token },
      data: { name: '技术分享' },
    });

    const createArt = await request.post('/api/admin/article', {
      headers: { token },
      data: {
        title: 'VanBlog v1.0 架构解析',
        content: '这是原始文章引言。\n\n<!-- more -->\n\n## 正文\n\n```ts\nconst ok = true;\n```',
        category: '技术分享',
        tags: ['VanBlog', 'SQLite'],
        pathname: 'vanblog-v1-arch',
      },
    });
    const createdArt = (await createArt.json()).data;
    expect(createdArt?.id).toBeTruthy();

    // 3. Open Admin Editor -> test AI Polish drawer & Revision History drawer in real browser
    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
    }, token);

    await page.goto(`/admin/editor?type=article&id=${createdArt.id}`);
    await expect(page.locator('[data-testid="editor-title-input"]')).toHaveValue(
      'VanBlog v1.0 架构解析',
      { timeout: 20000 },
    );

    // Open AI Polish Drawer
    await page.locator('[data-testid="editor-ai-btn"]').click();
    const aiDrawer = page.locator('[data-testid="ai-polish-drawer"]');
    await expect(aiDrawer).toBeVisible({ timeout: 10000 });
    await aiDrawer.locator('[data-testid="ai-run-btn"]').click();
    await expect(aiDrawer.locator('[data-testid="ai-output-textarea"]')).toContainText(
      'AI 润色完成',
      { timeout: 15000 },
    );
    await expect(aiDrawer.locator('[data-testid="ai-diff-view"]')).toBeVisible();
    await aiDrawer.locator('[data-testid="ai-apply-btn"]').click();
    await page.waitForTimeout(500);

    // Verify Revision History Drawer recorded pre-polish backup!
    await page.locator('[data-testid="editor-revision-btn"]').click();
    const revDrawer = page.locator('[data-testid="revision-drawer"]');
    await expect(revDrawer).toBeVisible({ timeout: 10000 });
    await expect(revDrawer).toContainText('AI 润色', { timeout: 10000 });
    await page.keyboard.press('Escape');

    // Save via the API and verify the real post-update regeneration path.
    const updateRes = await request.put(`/api/admin/article/${createdArt.id}`, {
      headers: { token },
      data: {
        content: '这是更新后的 VanBlog v1.0 正文。\n\n<!-- more -->\n\n## 新架构亮点\n\n支持 Drizzle SQLite 与原生评论系统！',
      },
    });
    expect(updateRes.ok()).toBeTruthy();
    expect((await updateRes.json()).data?.modifiedCount).toBe(1);

    // Verify export-all markdown ZIP works
    const zipRes = await request.get('/api/admin/article/export/markdown-zip', {
      headers: { token },
    });
    expect(zipRes.status()).toBe(200);
    const zipBuf = await zipRes.body();
    expect(zipBuf.slice(0, 2).toString('utf8')).toBe('PK');

    // The server debounces regeneration. A single page load during the old
    // generation will never update in place. Wait for the actual new HTML.
    await expect.poll(async () => {
      const response = await request.get('/post/' + createdArt.pathname);
      return (await response.text()).includes('支持 Drizzle SQLite 与原生评论系统');
    }).toBe(true);

    // 4. Verify article renders cleanly on public website with Quick Share bar
    await page.goto(`/post/${createdArt.pathname}`);
    await expect(page.locator('body')).toContainText('VanBlog v1.0 架构解析');
    await expect(page.locator('body')).toContainText('支持 Drizzle SQLite 与原生评论系统');
    await expect(page.locator('.vanblog-share-bar')).toContainText('快捷分享');
    // The public slug must never become the numeric write identifier.
    await expect(page.locator('.post-edit')).toHaveAttribute('href', `/admin/editor?type=article&id=${createdArt.id}`);
    const offset = await page.locator('.reader-title').evaluate(title => {
      const card = title.closest('.post-card')!.getBoundingClientRect();
      const text = title.getBoundingClientRect();
      return Math.abs((card.left + card.right - text.left - text.right) / 2);
    });
    expect(offset).toBeLessThan(1);
  });
});
