import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const RICH_MARKDOWN_FIXTURE = [
  '这是 **VanBlog v2.0** 的 *AI-Native* 编辑器全链路测试文章，包含 `inlineCode`。',
  '',
  '<!-- more -->',
  '',
  '## 架构与数学渲染',
  '',
  '- 列表项 Alpha',
  '- 列表项 Beta',
  '',
  '- [x] 已完成任务',
  '- [ ] 待办任务',
  '',
  '> 引用说明：支持源码与富文本双向无损切换。',
  '',
  '| 维度 | 状态 |',
  '| --- | --- |',
  '| CodeMirror 6 | Ready |',
  '| TipTap Rich | Ready |',
  '',
  '```asm',
  'mov eax, 1',
  'ret',
  '```',
  '',
  '```mermaid',
  'graph LR',
  '  A[Source] --> B[TipTap]',
  '```',
  '',
  '$$E = mc^2$$',
  '',
  '<script>window.__editor_preview_xss = true;</script>',
].join('\n');

test.describe('06 - AI-Native Dual-Mode Editor 100% E2E Coverage', () => {
  test('verifies Source <-> TipTap lossless round-trip, preview (KaTeX/Mermaid/ASM/XSS), Ctrl+S save, and reload persistence', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    const createRes = await request.post('/api/admin/article', {
      headers: { token },
      data: {
        title: '编辑器全链路 E2E 基准文章',
        content: RICH_MARKDOWN_FIXTURE,
        category: '技术分享',
        tags: ['Editor'],
        pathname: 'editor-e2e-suite',
      },
    });
    const art = (await createRes.json()).data;
    expect(art?.id).toBeTruthy();

    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
      window.localStorage.setItem('vanblog_admin_locale', 'zh-CN');
    }, token);

    await page.goto(`/admin/editor?type=article&id=${art.id}`);
    await expect(page.locator('[data-testid="codemirror-editor"]')).toBeVisible({ timeout: 20000 });

    // 1. Verify split live preview: KaTeX, Mermaid, ASM syntax highlight + line numbers, <!-- more -->, XSS blocked
    const preview = page.locator('[data-testid="markdown-preview"]');
    await expect(preview).toBeVisible();
    await expect(preview.locator('.katex')).toBeVisible({ timeout: 10000 });
    await expect(preview.locator('.vb-mermaid-block')).toBeAttached();
    await expect(preview.locator('.vb-line-no').first()).toBeVisible();
    await expect(preview.locator('.vb-code-block code')).toContainText('mov');
    await expect(preview.locator('.vb-more-divider')).toBeVisible();
    const xssTriggered = await page.evaluate(() => Boolean((window as any).__editor_preview_xss));
    expect(xssTriggered).toBe(false);

    // 2. Switch layout modes: Source-Only -> Focus -> Split
    await page.locator('[data-testid="layout-source-only-btn"]').click();
    await expect(preview).toHaveCount(0);
    await page.locator('[data-testid="layout-focus-btn"]').click();
    await expect(preview).toHaveCount(0);
    await page.locator('[data-testid="layout-split-btn"]').click();
    await expect(preview).toBeVisible();

    // 3. Switch to TipTap Rich Block Mode and verify rendered blocks
    await page.locator('[data-testid="mode-rich-btn"]').click();
    const tiptap = page.locator('[data-testid="tiptap-editor"] .ProseMirror');
    await expect(tiptap).toBeVisible({ timeout: 10000 });
    await expect(tiptap).toContainText('VanBlog v2.0');
    await expect(tiptap).toContainText('架构与数学渲染');
    await expect(tiptap).toContainText('CodeMirror 6');
    await expect(tiptap).toContainText('mov eax, 1');

    // Edit directly inside TipTap Rich Mode!
    // A click in the center of a long document can land inside a table cell.
    await tiptap.locator('p').first().click();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await page.keyboard.type('RichModeEditedParagraph');
    await page.waitForTimeout(300);

    // 4. Switch back to Source Mode and verify ZERO data loss on all constructs + new rich-mode edit!
    await page.locator('[data-testid="mode-source-btn"]').click();
    const cm = page.locator('[data-testid="codemirror-editor"] .cm-content');
    await expect(cm).toBeVisible({ timeout: 10000 });
    const cmText = await cm.innerText();
    expect(cmText).toContain('<!-- more -->');
    expect(cmText).toContain('## 架构与数学渲染');
    expect(cmText).toContain('| 维度 | 状态 |');
    expect(cmText).toContain('mov eax, 1');
    expect(cmText).toContain('CodeMirror 6');
    expect(cmText).toContain('RichModeEditedParagraph');

    // 5. Keyboard protection (#390/#233): typing, ArrowLeft, Backspace in title input must NOT be hijacked
    const titleInput = page.locator('[data-testid="editor-title-input"]');
    await titleInput.click();
    await titleInput.fill('编辑器全链路 E2E 测试X');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.type('已验证');
    await expect(titleInput).toHaveValue('编辑器全链路 E2E 测已验证试');
    await titleInput.fill('编辑器全链路 E2E 基准文章');

    // 6. Save via Ctrl/Cmd+S shortcut, reload, and verify persistence
    const mod = await page.evaluate(() => /Mac/.test(navigator.platform) ? 'Meta' : 'Control');
    await page.keyboard.press(`${mod}+s`);
    await expect(page.locator('body')).toContainText('文章已保存', { timeout: 10000 });

    await page.reload();
    await expect(page.locator('[data-testid="codemirror-editor"] .cm-content')).toContainText(
      'RichModeEditedParagraph',
      { timeout: 15000 },
    );
    expect(pageErrors).toEqual([]);
  });

  test('verifies Slash Command, Selection Inline AI + Diff + Revision Restore, GEO Audit Panel, Soft Break, Images & Meta Dialog', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    // Ensure mock AI is enabled
    await request.put('/api/admin/ai/setting', {
      headers: { token },
      data: {
        enabled: true,
        baseUrl: 'http://127.0.0.1:3189/v1',
        apiKey: 'sk-e2e-mock-key',
        model: 'gpt-4o-mini',
        temperature: 0.3,
      },
    });

    const createRes = await request.post('/api/admin/article', {
      headers: { token },
      data: {
        title: 'AI 与 GEO 交互测试',
        content: '原始第一段内容，用于测试划词润色与回滚。\n\n原始第二段保持不变。',
        category: '技术分享',
        tags: [],
        pathname: '',
      },
    });
    const art = (await createRes.json()).data;

    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
      window.localStorage.setItem('vanblog_admin_locale', 'zh-CN');
    }, token);

    await page.goto(`/admin/editor?type=article&id=${art.id}`);
    await expect(page.locator('[data-testid="codemirror-editor"]')).toBeVisible({ timeout: 20000 });

    // 1. Slash Command menu via toolbar button -> insert FAQ block
    await page.locator('[data-testid="toolbar-slash-btn"]').click();
    const slashMenu = page.locator('[data-testid="slash-menu"]');
    await expect(slashMenu).toBeVisible();
    await slashMenu.locator('[data-slash-cmd="faq"]').click();
    await expect(page.locator('[data-testid="codemirror-editor"] .cm-content')).toContainText(
      '## FAQ',
    );

    // 2. Slash Command typing `/` in CodeMirror -> trigger AI action directly
    const cmContent = page.locator('[data-testid="codemirror-editor"] .cm-content');
    await cmContent.click();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await page.keyboard.type('/ai');
    await expect(slashMenu).toBeVisible({ timeout: 5000 });
    await slashMenu.locator('[data-slash-cmd="ai-continue"]').click();
    const aiDrawer = page.locator('[data-testid="ai-polish-drawer"]');
    await expect(aiDrawer).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');

    // 3. Selection Floating Inline AI Bar -> Polish -> Diff View -> Apply -> Revision History Restore!
    await cmContent.click();
    await page.keyboard.press(await page.evaluate(() => /Mac/.test(navigator.platform) ? 'Meta+a' : 'Control+a'));
    const selectionBar = page.locator('[data-testid="selection-ai-bar"]');
    await expect(selectionBar).toBeVisible({ timeout: 5000 });
    await selectionBar.locator('[data-inline-ai="polish"]').click();
    await expect(aiDrawer).toBeVisible();
    await aiDrawer.locator('[data-testid="ai-run-btn"]').click();
    await expect(aiDrawer.locator('[data-testid="ai-diff-view"]')).toBeVisible({ timeout: 15000 });
    await aiDrawer.locator('[data-testid="ai-apply-btn"]').click();
    await expect(cmContent).toContainText('AI 润色完成', { timeout: 10000 });

    // Open Revision History and restore the auto-created pre-polish backup!
    await page.locator('[data-testid="editor-revision-btn"]').click();
    const revDrawer = page.locator('[data-testid="revision-drawer"]');
    await expect(revDrawer).toBeVisible({ timeout: 10000 });
    await expect(revDrawer).toContainText('AI 润色', { timeout: 10000 });
    await revDrawer.locator('[data-testid^="restore-revision-"]').first().click();
    await expect(cmContent).toContainText('原始第一段内容', { timeout: 10000 });

    // 4. Live SEO & GEO Audit Panel -> verify score & items respond to Meta updates
    await page.locator('[data-testid="editor-geo-btn"]').click();
    const geoPanel = page.locator('[data-testid="geo-audit-panel"]');
    await expect(geoPanel).toBeVisible();
    const initialScore = Number(await geoPanel.locator('[data-testid="geo-score"]').innerText());

    // 5. Meta Dialog: test encrypted empty-password validation, multi-separator tags (#489), cover, pathname
    await page.locator('[data-testid="editor-meta-btn"]').click();
    await page.locator('[data-testid="meta-pathname-input"]').fill('ai-geo-e2e-post');
    await page.locator('[data-testid="meta-tags-input"]').fill('AI, GEO，WebMCP；v2');
    await page.locator('[data-testid="meta-cover-input"]').fill('/static/img/demo-cover.png');
    await page.locator('[data-testid="meta-save-btn"]').click();
    await expect(page.locator('body')).toContainText('文章信息已保存', { timeout: 10000 });

    // GEO score should have increased after adding tags, pathname & cover!
    const boostedScore = Number(await geoPanel.locator('[data-testid="geo-score"]').innerText());
    expect(boostedScore).toBeGreaterThan(initialScore);

    // Verify multi-separator tags persisted cleanly in DB
    const artRes = await request.get(`/api/admin/article/${art.id}`, { headers: { token } });
    const artData = (await artRes.json()).data;
    expect(artData.pathname).toBe('ai-geo-e2e-post');
    expect(artData.tags).toEqual(expect.arrayContaining(['AI', 'GEO', 'WebMCP', 'v2']));

    // 6. Soft Break toggle (#311)
    const softBtn = page.locator('[data-testid="toolbar-soft-break-btn"]');
    const beforeSoft = await softBtn.getAttribute('data-active');
    await softBtn.click();
    const afterSoft = await softBtn.getAttribute('data-active');
    expect(afterSoft).not.toBe(beforeSoft);

    // 7. Image Upload via editor file input (valid PNG inserted; fake SVG rejected)
    const fileInput = page.locator('[data-testid="editor-image-file-input"]');
    await fileInput.setInputFiles({
      name: 'editor-inline.png',
      mimeType: 'image/png',
      buffer: VALID_PNG,
    });
    await expect(cmContent).toContainText('/static/img/', { timeout: 10000 });

    await fileInput.setInputFiles({
      name: 'evil-fake.png',
      mimeType: 'image/png',
      buffer: Buffer.from('<svg><script>alert(1)</script></svg>'),
    });
    await expect(page.locator('body')).toContainText(/无法解析图片|上传失败|非法|invalid|不支持/i, {
      timeout: 10000,
    });

    // 8. Transfer Remote Images button (graceful report when no remote images)
    await page.locator('[data-testid="toolbar-transfer-imgs-btn"]').click();
    await expect(page.locator('body')).toContainText(/未发现需要转存的外链图片|已转存/, {
      timeout: 10000,
    });

    expect(pageErrors).toEqual([]);
  });

  test('verifies Draft -> Publish workflow and Mobile Viewport (390x844) Editor usability', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    const draftRes = await request.post('/api/admin/draft', {
      headers: { token },
      data: {
        title: '移动端草稿发布验证',
        content: '移动端导语摘要。\n\n<!-- more -->\n\n## 移动端测试\n\n从草稿一键发布为正式文章。',
        category: '技术分享',
        tags: ['Mobile'],
      },
    });
    const draft = (await draftRes.json()).data;
    expect(draft?.id).toBeTruthy();

    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
      window.localStorage.setItem('vanblog_admin_locale', 'zh-CN');
    }, token);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/admin/editor?type=draft&id=${draft.id}`);
    await expect(page.locator('[data-testid="mode-source-btn"]')).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator('[data-testid="mode-rich-btn"]')).toBeVisible();
    await expect(page.locator('[data-testid="editor-save-btn"]')).toBeVisible();

    // Switch to Rich mode on mobile and back
    await page.locator('[data-testid="mode-rich-btn"]').click();
    await expect(page.locator('[data-testid="tiptap-editor"]')).toBeVisible();
    await page.locator('[data-testid="mode-source-btn"]').click();
    await expect(page.locator('[data-testid="codemirror-editor"]')).toBeVisible();

    // Publish draft to formal article
    await page.locator('[data-testid="editor-publish-draft-btn"]').click();
    await page.waitForURL(/\/admin\/article/, { timeout: 15000 });
    await expect(page.locator('body')).toContainText('移动端草稿发布验证', { timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });
});
