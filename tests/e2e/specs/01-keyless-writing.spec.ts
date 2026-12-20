import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

test('start with an outline, review locally and compare an external revision without a model', async ({
  page,
  request,
  context,
}) => {
  const token = await getAdminToken(request);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript((tok) => {
    localStorage.setItem('token', tok);
    localStorage.setItem('vanblog_admin_locale', 'zh-CN');
  }, token);
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/ai\/|\/revision|\/draft/.test(r.url())) sent.push(r.url());
  });
  await page.goto('/admin/agent');
  await expect(page.getByTestId('local-start')).toBeVisible();
  await page.getByTestId('start-outline').click();
  const editor = page.locator('[data-testid="codemirror-editor"] .cm-content');
  await expect(editor).toContainText('操作步骤');
  await editor.click();
  const all = await page.evaluate(() => (/Mac/.test(navigator.platform) ? 'Meta+a' : 'Control+a'));
  await page.keyboard.press(all);
  await page.keyboard.insertText('一段导语。\n\n### 后文\n\n![](image.png)');
  await page.getByTestId('editor-ai-btn').click();
  const report = page.getByTestId('writing-report');
  await expect(report).toContainText('图片缺少说明');
  await expect(report).toContainText('标题层级有跳跃');
  await page.getByTestId('use-lead').click();
  await expect(editor).toContainText('<!-- more -->');
  await editor.click();
  await page.keyboard.press(all);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.down('Shift');
  await page.keyboard.press('End');
  await page.keyboard.up('Shift');
  await page.locator('[data-inline-ai="polish"]').click();
  await page.getByTestId('copy-prompt').click();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain('一段导语。');
  expect(prompt).not.toContain('后文');
  await page.getByTestId('manual-result').fill('修改后的导语。');
  await expect(page.getByTestId('ai-diff-view')).toContainText('一段导语。');
  await expect(editor).not.toContainText('修改后的导语。');
  await page.getByTestId('ai-apply-btn').click();
  await expect(editor).toContainText('修改后的导语。');
  await expect(editor).toContainText('后文');
  expect(sent).toEqual([]);
});

test('demo and mobile offer writing tools without live AI or saving', async ({ page, request }) => {
  const token = await getAdminToken(request);
  await page.addInitScript((tok) => {
    localStorage.setItem('token', tok);
    localStorage.setItem('vanblog_admin_locale', 'en');
  }, token);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.route('**/api/admin/ai/agent/meta', (route) =>
    route.fulfill({ json: { statusCode: 200, data: { isDemo: true, ready: false } } }),
  );
  await page.goto('/admin/agent');
  await expect(page.getByTestId('local-start')).toContainText('Saved drafts are shared');
  await page.getByRole('button', { name: 'Journal' }).click();
  await page.getByTestId('start-outline').click();
  await expect(page.locator('.cm-content')).toContainText('That day');
  await page.getByTestId('editor-ai-btn').click();
  await page.getByTestId('writing-edit').click();
  await expect(page.getByTestId('manual-result')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('first post can be published from a blank dashboard outline without a divider', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  await page.addInitScript((tok) => localStorage.setItem('token', tok), token);
  await page.goto('/admin/welcome');
  await page.getByTestId('outline-starter').click();
  await page.getByTestId('writing-report').getByRole('button').first().click();
  await page.getByTestId('editor-title-input').fill('第一篇文章');
  const editor = page.locator('.cm-content');
  await expect(editor).toContainText('操作步骤');
  await editor.click();
  await page.keyboard.press(
    await page.evaluate(() => (/Mac/.test(navigator.platform) ? 'Meta+a' : 'Control+a')),
  );
  await page.keyboard.insertText('这篇文章没有手动分隔摘要。\n\n## 第一步\n\n测试正文。');
  await page.getByTestId('editor-publish-draft-btn').click();
  const publish = page.waitForResponse('**/api/admin/draft/publish?*');
  await page.getByTestId('meta-save-btn').click();
  const article = (await (await publish).json()).data;
  expect(article.id).toBeTruthy();
  const saved = (
    await (await request.get('/api/admin/article/' + article.id, { headers: { token } })).json()
  ).data;
  expect(saved.content).toContain('测试正文');
  expect(saved.content).not.toContain('<!-- more -->');
  await expect(page).toHaveURL(/\/admin\/article$/);
  await request.delete('/api/admin/article/' + article.id, { headers: { token } });
});

// The test harness routes requests to a local gateway. Simulate the official
// service's disclosure for tests which exercise its archive and quota UI.
async function officialStatus(page: import('@playwright/test').Page) {
  await page.route('**/api/admin/ai/writing-status', (route) =>
    route.fulfill({
      json: {
        statusCode: 200,
        data: { community: true, isDemo: false, editing: false, writing: false, metadata: false },
      },
    }),
  );
}

test('community edits require an explicit click and send only the selection', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  const headers = { token };
  const path = '/api/admin/ai/community';
  expect((await request.post(path, { data: {} })).status()).toBe(401);
  const site = '/api/admin/meta/site';
  const original = (await (await request.get(site, { headers })).json()).data;
  const update = (baseUrl: string) =>
    request.put(site, { headers, data: { ...original, baseUrl } });
  try {
    await update('https://blog.example.org');
    await officialStatus(page);
    await page.addInitScript((tok) => {
      localStorage.setItem('token', tok);
      localStorage.setItem('vanblog_admin_locale', 'zh-CN');
    }, token);
    await page.setViewportSize({ width: 390, height: 844 });
    const sent: any[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith(path)) sent.push(r.postDataJSON());
    });
    await page.goto('/admin/agent');
    await page.getByTestId('start-outline').click();
    const editor = page.locator('[data-testid="codemirror-editor"] .cm-content');
    await expect(editor).toContainText('操作步骤');
    await editor.click();
    const all = await page.evaluate(() =>
      /Mac/.test(navigator.platform) ? 'Meta+a' : 'Control+a',
    );
    await page.keyboard.press(all);
    await page.keyboard.insertText('第一段。\n\n不发送后文。');
    await page.keyboard.press(all);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+End');
    await page.locator('[data-inline-ai="polish"]').click();
    const btn = page.getByTestId('community-run');
    await expect(btn).toContainText('发送选段');
    await expect(page.getByTestId('archive-consent')).not.toBeChecked();
    expect(sent).toEqual([]);
    await btn.click();
    await expect(page.getByTestId('community-panel')).toContainText('还剩 9 次');
    expect(sent).toEqual([{ action: 'polish', content: '第一段。', consent: true }]);
    await expect(editor).not.toContainText('改稿：');
    await expect(page.getByTestId('ai-diff-view')).toContainText('改稿：第一段。');
    const key = await (await request.get('/api/public/community-ai/key')).text();
    expect(key).toMatch(/^[a-zA-Z0-9+/]{43}=$/);
    await page.getByRole('button', { name: '放弃', exact: true }).click();
    await page.getByTestId('archive-consent').check();
    await expect(btn).toContainText('发送并留存全文');
    await btn.click();
    await expect(page.getByTestId('ai-diff-view')).toContainText('改稿：第一段。');
    expect(sent[1]).toMatchObject({
      archiveConsent: true,
      article: '第一段。\n\n不发送后文。',
      content: '第一段。',
    });
    await page.getByTestId('ai-apply-btn').click();
    await expect(editor).toContainText('改稿：第一段。');
    await expect(editor).toContainText('不发送后文。');
    await expect.poll(() => sent[2]?.action).toBe('adopt');
    expect(sent[2].content).toMatch(/^[a-f0-9]{32}$/);
  } finally {
    await update(original.baseUrl);
  }
});

test('full-text community edits explain exhausted budgets and leave manual editing available', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  await page.addInitScript((tok) => {
    localStorage.setItem('token', tok);
    localStorage.setItem('vanblog_admin_locale', 'en');
  }, token);
  await officialStatus(page);
  await page.route('**/api/admin/ai/community', (route) =>
    route.fulfill({ json: { statusCode: 400, data: { code: 'budget' } } }),
  );
  await page.goto('/admin/agent');
  await page.getByTestId('start-outline').click();
  await page.getByTestId('editor-ai-btn').click();
  await page.getByTestId('writing-edit').click();
  await expect(page.getByTestId('community-run')).toContainText('Send full text');
  await page.getByTestId('community-run').click();
  await expect(page.getByTestId('community-panel')).toContainText('midnight Singapore time');
  await expect(page.getByTestId('copy-prompt')).toBeEnabled();
  await page.getByTestId('ai-action-select').selectOption('custom');
  await expect(page.getByTestId('community-panel')).toHaveCount(0);
});

test('first draft respects HTTP, discloses the actual service and applies only reviewed suggestions', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  const headers = { token };
  const site = '/api/admin/meta/site';
  const original = (await (await request.get(site, { headers })).json()).data;
  const update = (baseUrl: string) =>
    request.put(site, { headers, data: { ...original, baseUrl } });
  await page.addInitScript((t) => {
    localStorage.setItem('token', t);
    localStorage.setItem('vanblog_admin_locale', 'zh-CN');
  }, token);
  const sent: any[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/admin/ai/community')) sent.push(r.postDataJSON());
  });
  const by = page.getByTestId.bind(page);
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await update('http://blog.example.org');
    await page.goto('/admin/editor?type=draft&tools=1');
    await expect(by('writing-site-url')).toContainText('HTTPS');
    await expect(by('outline-generate')).toHaveCount(0);
    await update('https://blog.example.org');
    await page.reload();
    await expect(by('writing-start')).toContainText('127.0.0.1');
    await by('writing-topic').fill('沿河散步');
    expect(sent).toEqual([]);
    await by('outline-generate').click();
    await expect(by('outline-result')).toHaveValue(/起点/);
    expect(sent[0]).toEqual({ action: 'outline', content: '沿河散步', consent: true });
    await expect(by('editor-title-input')).toHaveValue('');
    await by('outline-insert').click();
    await expect(by('editor-title-input')).toHaveValue('沿河散步');
    await expect(by('codemirror-editor')).toContainText('起点');
    await by('writing-summary').click();
    await expect(by('community-panel')).toContainText('127.0.0.1');
    await expect(by('community-panel')).not.toContainText('OpenRouter');
    await expect(by('archive-consent')).toHaveCount(0);
    await by('community-run').click();
    await by('ai-apply-btn').click();
    await expect(by('codemirror-editor')).toContainText('关于散步的随笔');
    await expect(by('codemirror-editor')).toContainText('起点');
    await by('writing-tags').click();
    await by('community-run').click();
    await by('ai-use-tags').click();
    await expect(by('meta-tags-input')).toHaveValue('散步, 生活');
    await by('meta-save-btn').click();
    await by('editor-publish-draft-btn').click();
    await expect(by('meta-tags-input')).toHaveValue('散步, 生活');
  } finally {
    await update(original.baseUrl);
  }
});
