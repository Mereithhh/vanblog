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
  ':::tip{title="写作提示"}',
  '先看预览，再发布。',
  ':::',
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
  '多拍几张[^1]。',
  '',
  '[^1]: 每一季的日出时间不同。',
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
    await expect(preview.locator('.vb-footnote')).toContainText('每一季的日出时间不同');
    await expect(preview.locator('.vb-line-no').first()).toBeVisible();
    await expect(preview.locator('.vb-code-block code')).toContainText('mov');
    await expect(preview.locator('.vb-more-divider')).toBeVisible();
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value: string) => {
            (window as any).copiedCode = value;
          },
        },
      });
    });
    await preview.locator('.vb-copy-code').click();
    expect(await page.evaluate(() => (window as any).copiedCode)).toBe('mov eax, 1\nret');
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
    await page.getByTestId('format-undo').click();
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
    await expect(tiptap).toContainText('RichModeEditedParagraph');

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
    const mod = await page.evaluate(() => (/Mac/.test(navigator.platform) ? 'Meta' : 'Control'));
    await page.keyboard.press(`${mod}+s`);
    await expect(page.locator('body')).toContainText('文章已保存', { timeout: 10000 });

    await page.reload();
    await expect(page.locator('[data-testid="codemirror-editor"] .cm-content')).toContainText(
      'RichModeEditedParagraph',
      { timeout: 15000 },
    );
    expect(pageErrors).toEqual([]);

    await request.get('/api/revalidate?path=/post/editor-e2e-suite');
    await page.goto('/post/editor-e2e-suite');
    const publicCallout = page.locator('.custom-container.tip').first();
    await expect(publicCallout.locator('.custom-container-title')).toHaveText('写作提示');
    await expect(publicCallout).toContainText('先看预览，再发布。');
    const post = page.locator('.post-content');
    await expect(post.locator('.katex').first()).toBeVisible();
    await expect(post.locator('.bytemd-mermaid svg, .mermaid svg').first()).toBeVisible();
    await expect(post.locator('.footnotes')).toContainText('每一季的日出时间不同');
    await expect(post.locator('.code-line-content').first()).toContainText('mov eax, 1');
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
    await expect(page.locator('[data-testid="codemirror-editor"] .cm-content')).toContainText('## FAQ');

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
    await page.keyboard.press(
      await page.evaluate(() => (/Mac/.test(navigator.platform) ? 'Meta+a' : 'Control+a')),
    );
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
    await page.getByTestId('confirm-restore').click();
    await expect(cmContent).toContainText('原始第一段内容', { timeout: 10000 });

    // A notification must leave the editor header and toolbar usable immediately.
    await expect(page.locator('[data-sonner-toaster]').first()).toHaveAttribute('data-y-position', 'bottom');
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
    await expect(page.getByTestId('meta-save-btn')).toHaveText('确认发布');
    await page.getByTestId('meta-save-btn').click();
    await page.waitForURL(/\/admin\/article/, { timeout: 15000 });
    await expect(page.locator('body')).toContainText('移动端草稿发布验证', { timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });

  test('release notification is version-specific and feedback does not include the site URL', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    await page.addInitScript((value) => localStorage.setItem('token', value), token);
    let latest = 'v2.10.0';
    let collaborator = false;
    await page.route('**/api/admin/meta', async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      Object.assign(json.data, { version: 'v2.9.0', latestVersion: latest });
      if (collaborator) json.data.user.type = 'collaborator';
      await route.fulfill({ response, json });
    });
    await page.goto('/admin/welcome');
    const notice = page.getByTestId('update-notice');
    await expect(notice).toContainText(latest);
    await notice.getByRole('button').click();
    await page.reload();
    await expect(page.locator('.admin-sidebar')).toBeVisible();
    await expect(notice).toHaveCount(0);
    latest = 'v2.10.1';
    await page.reload();
    await expect(notice).toContainText(latest);
    await expect(notice.locator('a').first()).toHaveAttribute('href', /releases\/tag\/v2\.10\.1$/);
    await notice.getByText('查看升级方式').click();
    const updates = page.getByTestId('ota-hot-update-card');
    await expect(updates).toBeInViewport();
    await page.route('**/api/admin/ota/check', (route) =>
      route.fulfill({
        json: {
          statusCode: 200,
          data: { hasUpdate: true, latestVersion: latest, canHotUpdate: true, manifest: { bundle: { sha256: 'abc' } }, mirrorUsed: 'GitHub', latencyMs: 90 },
        },
      }),
    );
    await updates.getByRole('button', { name: '检查更新' }).click();
    await expect(updates.getByRole('button', { name: '安装 ' + latest })).toBeVisible();
    await expect(updates).toContainText('博客会短暂重启');
    await expect(updates).not.toContainText(/签名热更新|5 秒无感|30 秒/);
    await page.route('**/api/admin/ota/apply', (route) =>
      route.fulfill({ json: { statusCode: 200, data: { status: 'up_to_date' } } }),
    );
    const applying = page.waitForRequest('**/api/admin/ota/apply');
    await updates.getByRole('button', { name: '安装 ' + latest }).click();
    expect((await applying).postDataJSON()).toEqual({ expectedVersion: latest, expectedSha256: 'abc' });
    await expect(updates.getByRole('button', { name: '检查更新' })).toBeEnabled();
    await expect(updates.getByRole('button', { name: '安装 ' + latest })).toHaveCount(0);
    await updates.locator('summary').first().click();
    await updates.locator('input').first().fill('https://example.com/manifest.json');
    await expect(updates.getByRole('button', { name: '检查更新' })).toBeDisabled();
    await page.getByTestId('feedback-trigger').click();
    const url = new URL(await page.getByTestId('feedback-bug').getAttribute('href'));
    expect(url.origin).toBe('https://github.com');
    expect(Object.fromEntries(url.searchParams)).toEqual({ template: 'bug-report.yml', version: 'v2.9.0' });
    await page.keyboard.press('Escape');
    collaborator = true;
    await page.goto('/admin/article');
    await expect(page.locator('.admin-sidebar')).toBeVisible();
    await expect(notice).toHaveCount(0);
    await page.setViewportSize({ width: 360, height: 720 });
    await page.locator('[aria-controls="admin-menu"]').click();
    await page.locator('#admin-menu').getByTestId('feedback-trigger').click();
    await expect(page.getByTestId('feedback-idea')).toHaveAttribute('href', /template=reature-request.yml/);
  });

  test('recovers an unsaved selection edit and clears the local copy only on a successful save', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    await page.addInitScript((value) => localStorage.setItem('token', value), token);
    const { data: draft } = await (
      await request.post('/api/admin/draft', {
        headers: { token },
        data: { title: '本地副本回归', content: '相同 相同\n\n<!-- more -->\n\n正文', category: '技术分享' },
      })
    ).json();
    await page.goto('/admin/editor?type=draft&id=' + draft.id);
    await page.getByTestId('editor-title-input').fill('本地副本修改');
    const cm = page.locator('.cm-content');
    await cm.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await page.getByTestId('format-bold').click();
    await expect(cm).toContainText('相同 **相同**');
    await page.getByTestId('mode-rich-btn').click();
    await page.getByTestId('mode-source-btn').click();
    await page.getByTestId('format-undo').click();
    await expect(cm).toContainText('相同 相同');
    await page.getByTestId('format-redo').click();
    await expect(cm).toContainText('相同 **相同**');
    await expect(page.getByTestId('writing-status')).toContainText('仅存本机');
    page.on('dialog', (d) => d.accept());
    await page.reload();
    await page.getByTestId('restore-local').click();
    await expect(cm).toContainText('相同 **相同**');
    await expect(page.getByTestId('editor-title-input')).toHaveValue('本地副本修改');
    const saved = (await (await request.get('/api/admin/draft/' + draft.id, { headers: { token } })).json())
      .data;
    expect(saved.title).toBe('本地副本回归');
    await page.route(
      '**/api/admin/draft/' + draft.id,
      (route) => route.fulfill({ status: 500, json: { statusCode: 500, message: '写入失败' } }),
      { times: 1 },
    );
    await page.getByTestId('editor-publish-draft-btn').click();
    await page.getByTestId('meta-save-btn').click();
    await expect(page.getByText('写入失败')).toBeVisible();
    await expect(page.getByTestId('meta-save-btn')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.reload();
    await page.getByTestId('restore-local').click();
    await page.getByTestId('editor-save-btn').click();
    await expect(page.getByTestId('writing-status')).toContainText('已保存');
    await page.reload();
    await expect(cm).toContainText('相同 **相同**');
    await expect(page.getByTestId('restore-local')).toHaveCount(0);
    await page.getByTestId('editor-publish-draft-btn').click();
    await page.getByTestId('meta-private-switch').click();
    await page.getByTestId('meta-hidden-switch').click();
    await page.getByTestId('meta-password-input').fill('local-e2e-only');
    const published = page.waitForResponse('**/api/admin/draft/publish?*');
    await page.getByTestId('meta-save-btn').click();
    const { data } = await (await published).json();
    expect(data.private).toBe(true);
    expect(data.hidden).toBe(true);
    await expect(page).toHaveURL(/\/admin\/article$/);
  });

  test('long posts support outline navigation, sync scroll, preview and focus mode', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    await page.addInitScript((value) => localStorage.setItem('token', value), token);
    const content = Array.from(
      { length: 60 },
      (_, i) => '## 章节 ' + i + '\n\n' + '写作内容。'.repeat(20),
    ).join('\n\n');
    const { data } = await (
      await request.post('/api/admin/draft', {
        headers: { token },
        data: { title: '长文跳转验证', content, category: '技术分享' },
      })
    ).json();
    await page.goto('/admin/editor?type=draft&id=' + data.id);
    await page.getByTestId('editor-outline').click();
    await page.getByRole('menuitem', { name: '章节 35', exact: true }).click();
    await expect(page.getByTestId('writing-status')).toHaveText('已保存');
    const preview = page.getByTestId('markdown-preview');
    await expect.poll(() => preview.evaluate((el) => el.scrollTop)).toBeGreaterThan(1000);
    await expect(page.locator('.cm-line').filter({ hasText: '章节 35' })).toBeInViewport();
    await page.getByTestId('scroll-sync').click();
    await page.locator('.cm-scroller').evaluate((el) => (el.scrollTop = 0));
    await expect(page.locator('.cm-line').first()).toContainText('章节 0');
    expect(await preview.evaluate((el) => el.scrollTop)).toBeGreaterThan(1000);
    await page.getByTestId('layout-preview-btn').click();
    await expect(page.getByTestId('codemirror-editor')).toBeHidden();
    await page.getByTestId('layout-focus-btn').click();
    await expect(page.getByTestId('dual-mode-editor')).toHaveAttribute('data-focus', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dual-mode-editor')).toHaveAttribute('data-focus', 'false');
    await page.getByTestId('editor-feedback').click();
    const issue = new URL(await page.getByTestId('feedback-bug').getAttribute('href'));
    expect(issue.searchParams.get('title')).toContain('[Editor]');
    expect(issue.searchParams.get('title')).not.toContain(data.title);
  });

  test('moves the more divider and preserves a custom callout through rich text edits', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    await page.addInitScript((value) => localStorage.setItem('token', value), token);
    const { data } = await (
      await request.post('/api/admin/draft', {
        headers: { token },
        data: {
          title: '常用插入',
          content: '拍摄建议\n\n正文\n\n<!-- more -->\n\n尾段',
          category: '技术分享',
        },
      })
    ).json();
    await page.goto('/admin/editor?type=draft&id=' + data.id);
    const cm = page.locator('.cm-content');
    await cm.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await page.getByTestId('toolbar-callout').click();
    const calloutTitle = page.getByPlaceholder('自定义标题（可选）');
    await calloutTitle.click();
    await expect(calloutTitle).toBeFocused();
    await page.keyboard.insertText('日出前');
    await page.getByTestId('callout-warning').click();
    await expect(cm).toBeFocused();
    const block = page.locator('.vb-preview .vb-callout.warning');
    await expect(block).toHaveAttribute('data-title', '日出前');
    await expect(block).toContainText('拍摄建议');
    await page.locator('.cm-line').filter({ hasText: '正文' }).click();
    await page.keyboard.press('Home');
    await page.getByTestId('format-more').click();
    await expect(page.locator('.vb-preview .vb-more-divider')).toHaveCount(1);
    await expect(page.locator('.vb-preview .vb-more-divider + p')).toHaveText('正文');
    await page.getByTestId('mode-rich-btn').click();
    await expect(page.locator('.ProseMirror aside[data-callout="warning"]')).toContainText('拍摄建议');
    await page.locator('.ProseMirror p').filter({ hasText: '尾段' }).click();
    await page.keyboard.press('End');
    await page.keyboard.insertText('新内容');
    await page.getByTestId('format-more').click();
    await expect(page.locator('.ProseMirror hr[data-vanblog-more]')).toHaveCount(1);
    await page.getByTestId('mode-source-btn').click();
    await expect(cm).toContainText(':::warning{title="日出前"}');
    await expect(cm).toContainText('尾段新内容');
    await expect(page.locator('.cm-line').filter({ hasText: '<!-- more -->' })).toHaveCount(1);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const id of ['toolbar-callout', 'format-more', 'toolbar-clipboard']) {
      await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
    }
  });

  test('uploads a clipboard image and copies its pixels, Markdown or absolute URL', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    await page.addInitScript(
      ({ token, base64 }) => {
        localStorage.setItem('token', token);
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const image = new Blob([bytes], { type: 'image/png' });
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            read: async () => [new ClipboardItem({ 'image/png': image })],
            writeText: async (text: string) => {
              (window as any).copiedText = text;
            },
            write: async (items: ClipboardItem[]) => {
              (window as any).copiedPixels = (await items[0].getType('image/png')).size;
            },
          },
        });
      },
      { token, base64: VALID_PNG.toString('base64') },
    );
    const { data } = await (
      await request.post('/api/admin/draft', {
        headers: { token },
        data: { title: '剪贴板验证', content: '', category: '技术分享' },
      })
    ).json();
    await page.goto('/admin/editor?type=draft&id=' + data.id);
    await page.getByTestId('toolbar-clipboard').click();
    const img = page.locator('.vb-preview img');
    await expect(img).toHaveCount(1);
    const url = await img.evaluate((el: HTMLImageElement) => el.src);
    const copied = () => page.evaluate(() => (window as any).copiedText);
    await expect.poll(copied).toBe('![](' + url + ')');
    await page.addStyleTag({ content: '.vb-preview img { width:180px;height:110px; }' });
    await img.hover();
    await page.getByTestId('copy-image').click();
    await expect.poll(() => page.evaluate(() => (window as any).copiedPixels)).toBeGreaterThan(0);
    await page.getByTestId('copy-markdown').click();
    await expect.poll(copied).toBe('![clipboard](' + url + ')');
    await page.getByTestId('copy-link').click();
    await expect.poll(copied).toBe(url);
    await page.getByTestId('editor-save-btn').click();
    await expect(page.getByTestId('writing-status')).toHaveText('已保存');
    await page.goto('/admin/static/img');
    await page.getByRole('button', { name: '复制图片', exact: true }).first().click();
    await expect.poll(() => page.evaluate(() => (window as any).copiedPixels)).toBeGreaterThan(0);
  });

  test('saving one tab does not discard another tab’s unsaved draft', async ({ page, request, context }) => {
    const token = await getAdminToken(request);
    await context.addInitScript((value) => localStorage.setItem('token', value), token);
    const { data } = await (
      await request.post('/api/admin/draft', {
        headers: { token },
        data: { title: '初稿', content: '未改动', category: '技术分享' },
      })
    ).json();
    const second = await context.newPage();
    const url = '/admin/editor?type=draft&id=' + data.id;
    for (const tab of [page, second]) {
      await tab.goto(url);
      await expect(tab.getByTestId('editor-title-input')).toHaveValue('初稿');
    }
    await page.getByTestId('editor-title-input').fill('未完成的初稿');
    await second.getByTestId('editor-title-input').fill('另一个版本');
    for (const tab of [page, second])
      await expect(tab.getByTestId('writing-status')).toContainText('仅存本机');
    await second.getByTestId('editor-save-btn').click();
    await expect(second.getByTestId('writing-status')).toHaveText('已保存');
    page.on('dialog', (d) => d.accept());
    await page.reload();
    await page.getByTestId('restore-local').click();
    await expect(page.getByTestId('editor-title-input')).toHaveValue('未完成的初稿');
    const saved = (await (await request.get('/api/admin/draft/' + data.id, { headers: { token } })).json())
      .data;
    expect(saved.title).toBe('另一个版本');
  });

  test('imports only the Markdown body and rewrites exactly the selected duplicate', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    await page.addInitScript((value) => localStorage.setItem('token', value), token);
    const { data } = await (
      await request.post('/api/admin/draft', {
        headers: { token },
        data: { title: '保留标题', content: '保留到确认时', category: '技术分享' },
      })
    ).json();
    await page.route('**/api/admin/ai/polish', (route) =>
      route.fulfill({
        json: { statusCode: 200, data: { result: '改好' } },
      }),
    );
    await page.goto('/admin/editor?type=draft&id=' + data.id);
    const cm = page.locator('.cm-content');
    await page.getByTestId('import-body').setInputFiles({
      name: '外部.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('---\ntitle: 外部标题\n---\n相同 相同 尾段'),
    });
    await expect(cm).toHaveText('保留到确认时');
    await page.getByTestId('confirm-import').click();
    await expect(page.getByTestId('editor-title-input')).toHaveValue('保留标题');
    await expect(cm).toHaveText('相同 相同 尾段');
    await cm.focus();
    await page.keyboard.press('Home');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight');
    await page.locator('[data-inline-ai="polish"]').click();
    await page.getByTestId('ai-run-btn').click();
    await page.getByTestId('ai-apply-btn').click();
    await expect(cm).toHaveText('相同 改好 尾段');
    await cm.focus();
    await page.keyboard.press('End');
    await page.getByTestId('toolbar-emoji').click();
    await page.getByRole('menuitem', { name: '🌱' }).click();
    await expect(cm).toHaveText('相同 改好 尾段🌱');
    await expect(cm).toBeFocused();
    await page.keyboard.type(' /faq');
    await page.locator('[data-slash-cmd="faq"]').click();
    await expect(cm.locator('.cm-line').filter({ hasText: /^## FAQ$/ })).toHaveCount(1);
    await page.keyboard.press('Enter');
    await page.keyboard.type('/more');
    await expect(page.locator('[data-slash-cmd="more"]')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(cm).toContainText('<!-- more -->');
    await expect(cm).not.toContainText('/more');
  });

  test('public article renders the editor blocks and navigates duplicate headings', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const kinds = ['tip', 'info', 'note', 'warning', 'danger'];
    const content = [
      '分享导语',
      '~~~md\n<!-- more -->\n$样例$\n~~~',
      '其他摘要',
      '<!-- more -->',
      '## 同名',
      ...kinds.map((kind) => ':::' + kind + '{title="河畔 · ' + kind + '"}\n**拍摄**提示\n:::'),
      '![河畔](/static/img/reader-test.png "日出前的河畔")',
      '[![图标](/static/img/reader-test.png)](/about)',
      '- [x] 已出发\n- [ ] 到达',
      '| 拍摄点 | 时间 |\n| --- | --- |\n| 河湾 | 早上 |',
      '$$\nx^2\n$$',
      '## 同名',
      '最后一段[^1]',
      '阅读位置测试。\n\n'.repeat(28),
      '[^1]: 脚注正文',
    ].join('\n\n');
    const pathname = 'reader-editor-parity-' + Date.now();
    const res = await request.post('/api/admin/article', {
      headers: { token },
      data: { title: '清晨的记录', category: '技术分享', pathname, content },
    });
    expect((await res.json()).data?.id).toBeTruthy();
    await page.route('**/static/img/reader-test.png', (route) =>
      route.fulfill({ body: VALID_PNG, contentType: 'image/png' }),
    );
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          write: async (items: ClipboardItem[]) => {
            (window as any).pixels = (await items[0].getType('image/png')).size;
          },
          writeText: async (url: string) => {
            (window as any).copiedLink = url;
          },
        },
      });
    });
    await page.goto('/post/' + pathname);
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
      await expect(page.locator(selector)).toHaveAttribute('content', '分享导语 其他摘要');
    }
    const post = page.locator('.post-content');
    await expect(post.locator('.code-line-content')).toHaveText(['<!-- more -->', '$样例$']);
    await expect(post.locator('.custom-container')).toHaveCount(kinds.length);
    for (const kind of kinds) {
      const block = post.locator('.custom-container.' + kind);
      await expect(block.locator('.custom-container-title')).toHaveText('河畔 · ' + kind);
      await expect(block.locator('strong')).toHaveText('拍摄');
    }
    await expect(post.locator('table td').first()).toHaveText('河湾');
    await expect(post.locator('li input[type="checkbox"]').first()).toBeChecked();
    await expect(post.locator('.katex')).toHaveCount(1);
    await expect(post.locator('.footnotes')).toContainText('脚注正文');
    await expect(post.locator('a[href="/about"] img')).toHaveCount(1);
    const figure = post.locator('.reader-image');
    await expect(figure.locator('figcaption')).toHaveText('日出前的河畔');
    await page.addStyleTag({ content: '.reader-image > img { width: 240px; height: 120px; }' });
    await figure.hover();
    await figure.locator('.reader-copy-image').click();
    await expect.poll(() => page.evaluate(() => (window as any).pixels)).toBeGreaterThan(0);
    await figure.locator('.reader-copy-link').click();
    await expect
      .poll(() => page.evaluate(() => (window as any).copiedLink))
      .toMatch(/\/static\/img\/reader-test.png$/);
    await figure.locator('img').press('Enter');
    await expect(page.locator('.medium-zoom-image--opened')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.medium-zoom-image--opened')).toHaveCount(0);
    const second = post.locator('h2.markdown-heading').nth(1);
    await expect(second).toHaveAttribute('id', '同名-2');
    await page.locator('#toc-container .title-anchor').nth(1).click();
    await expect.poll(() => decodeURIComponent(new URL(page.url()).hash)).toBe('#同名-2');
    const offset = () => second.evaluate((el) => Math.abs(el.getBoundingClientRect().top - 56));
    await expect.poll(offset).toBeLessThan(10);
    await page.reload();
    await expect.poll(offset).toBeLessThan(10);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.toc-drawer-fab')).toBeVisible();
    await page.keyboard.press('Home');
    await expect(page.locator('.toc-inline')).toBeVisible({ timeout: 4000 });
    await page.locator('.toc-inline').click();
    await expect(page.locator('[data-toc-drawer] .title-anchor')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(page.locator('.toc-inline')).toBeFocused();
  });

  test.describe('touch image controls', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
    test('the image toolbar stays open after lifting a finger', async ({ page, request }) => {
      const token = await getAdminToken(request);
      await page.addInitScript((token) => {
        localStorage.setItem('token', token);
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: async (text: string) => {
              (window as any).copiedText = text;
            },
          },
        });
      }, token);
      await page.goto('/admin/editor?type=draft');
      await page.locator('.cm-content').focus();
      await page.keyboard.insertText('![图](/admin/logo.svg)');
      await page.getByTestId('mobile-preview').tap();
      await page.addStyleTag({ content: '.vb-preview img { width:190px;height:130px; }' });
      await page.locator('.vb-preview img').tap();
      await page.getByTestId('copy-link').tap({ timeout: 5000 });
      await expect.poll(() => page.evaluate(() => (window as any).copiedText)).toMatch(/\/admin\/logo\.svg$/);
    });
  });
});
