import { expect, test } from '@playwright/test';
import { createRequire } from 'node:module';
import path from 'node:path';
import { getAdminToken } from './auth-helper';

const { zipSync, strToU8 } = createRequire(path.resolve('packages/admin/package.json'))('fflate');

test('theme preview, cancel, save and reader widgets on desktop and mobile', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request),
    headers = { token };
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((t) => {
    if (window === window.top) localStorage.setItem('token', t);
  }, token);
  const active = async () => (await (await request.get('/api/public/theme/active')).json()).data;
  const before = await active();
  const open = async () => {
    await page.goto('/admin/site/theme');
    await page.locator('[data-edit-theme="' + before.themeId + '"]').click();
  };
  await open();
  const frame = page.frameLocator('[data-testid=reading-preview]');
  await page.getByTestId('font-family').fill('Georgia, serif');
  await expect(frame.locator('.markdown-body')).toHaveCSS('font-family', /Georgia/);
  await page.getByTestId('reset-typography').click();
  await expect(page.getByTestId('font-family')).toHaveValue(before.config.fontFamily || '');
  await page.getByTestId('font-family').fill('monospace');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('reading-preview')).toHaveCount(0);
  expect((await active()).config).toEqual(before.config);
  await open();
  await page.getByTestId('font-family').fill('Georgia, serif');
  if (process.env.VANBLOG_SHOTS) {
    await page.getByTestId('articleSize').press('ArrowRight');
    await expect(frame.locator('.markdown-body')).toHaveCSS('font-size', '17px');
    await page.screenshot({ path: process.env.VANBLOG_SHOTS + '/theme-editor.png' });
  }
  await page.getByTestId('articleSize').press('End');
  await page.getByTestId('articleLeading').press('Home');
  await page.getByTestId('accent-color').fill('#2455aa');
  await expect(frame.locator('.markdown-body')).toHaveCSS('font-size', '24px');
  await page.getByRole('button', { name: /暗色预览|Dark preview/ }).click();
  await expect(frame.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button', { name: /手机预览|Mobile preview/ }).click();
  await expect(page.getByTestId('reading-preview')).toHaveCSS('max-width', '375px');
  await page.getByRole('button', { name: /手机预览|Mobile preview/ }).click();
  await page.getByRole('button', { name: /暗色预览|Dark preview/ }).click();
  await page
    .locator('summary')
    .filter({ hasText: /文章侧栏|Article sidebar/ })
    .click();
  await page.getByTestId('recentPosts').click();
  await page.getByTestId('recentComments').click();
  await page.getByTestId('widgetTitle').fill('随笔');
  await page.getByTestId('widgetText').fill('去散步 <b>吧</b>');
  await page.getByTestId('widgetLink').fill('/about');
  await page
    .locator('summary')
    .filter({ hasText: /文章广告位|Sponsored link/ })
    .click();
  await page.getByTestId('adPosition').selectOption('footer');
  await page.getByTestId('adTitle').fill('我的书店');
  await page.getByTestId('adLink').fill('javascript:alert(1)');
  await page.getByTestId('save-theme').click();
  await expect(page.getByTestId('reading-preview')).toBeVisible();
  await page.getByTestId('adLink').fill('https://example.org/book');
  if (process.env.VANBLOG_SHOTS)
    await page.screenshot({ path: process.env.VANBLOG_SHOTS + '/editor.png' });
  await page.setViewportSize({ width: 375, height: 812 });
  const dialog = page.getByRole('dialog');
  expect(await dialog.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 1440, height: 900 });
  try {
    await page.getByTestId('save-theme').click();
    await expect(page.getByTestId('reading-preview')).toHaveCount(0);
    const after = await active();
    expect(after.config).toMatchObject({
      articleSize: 24,
      articleLeading: 1.3,
      adPosition: 'footer',
      recentPosts: true,
      recentComments: true,
    });
    expect(after.compiledCss).toContain('font-size: 24px');
    const create = async (title: string) =>
      (
        await (
          await request.post('/api/admin/article', {
            headers,
            data: {
              title,
              category: '技术分享',
              content: '一页随笔\n\n<!-- more -->\n\n## 正文\n\n雨停了。',
              tags: [],
            },
          })
        ).json()
      ).data;
    const prev = await create('Previous note');
    const comment = await request.post('/api/comment', {
      data: {
        url: '/post/' + prev.id,
        comment: 'A visible thought',
        nick: 'Reader',
        mail: 'reader@example.test',
      },
    });
    expect((await comment.json()).statusCode).toBe(200);
    const article = await create('A quiet morning');
    await page.goto('/post/' + article.id);
    const noScript = await page.context().browser()!.newPage({ javaScriptEnabled: false });
    try {
      await noScript.goto(page.url(), { waitUntil: 'domcontentloaded' });
      await expect(
        noScript.locator('[data-post-type=article] .post-content .markdown-body').first(),
      ).toHaveCSS('font-size', '24px');
    } finally {
      await noScript.close();
    }
    await expect(page.locator('[data-article-widgets]')).toContainText('Previous note');
    await expect(page.locator('[data-article-widgets]')).toContainText('A visible thought');
    const comments = async () =>
      (await (await request.get('/api/public/reading/comments')).json()).data;
    expect(await comments()).toContainEqual(
      expect.objectContaining({ rawComment: 'A visible thought' }),
    );
    await request.put('/api/admin/article/' + prev.id, {
      headers,
      data: { disableComments: true },
    });
    expect(await comments()).not.toContainEqual(
      expect.objectContaining({ rawComment: 'A visible thought' }),
    );
    await expect(page.locator('[data-article-widgets] a[href="/about"]')).toHaveText(
      '去散步 <b>吧</b>',
    );
    await expect(page.locator('[data-ad=footer] a')).toHaveAttribute('rel', /sponsored/);
    await expect(
      page.locator('[data-post-type=article] .post-content .markdown-body').first(),
    ).toHaveCSS('font-size', '24px');
    await page.setViewportSize({ width: 360, height: 760 });
    await expect(page.locator('[data-article-widgets]')).not.toBeVisible();
    await expect(page.locator('[data-ad=footer]')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  } finally {
    await request.put('/api/admin/theme/' + before.themeId, {
      headers,
      data: {
        config: {
          articleSize: null,
          articleLeading: null,
          widgetTitle: '',
          widgetText: '',
          widgetLink: '',
          recentPosts: false,
          recentComments: false,
          adPosition: 'off',
          adTitle: '',
          adLink: '',
          ...before.config,
        },
      },
    });
  }
});

test('ZIP and OOXML download boundaries and mismatched file rejection', async ({ request }) => {
  const headers = { token: await getAdminToken(request) };
  const upload = (name: string, files: Record<string, Uint8Array>) =>
    request.post('/api/admin/attachments', {
      headers,
      multipart: {
        file: { name, mimeType: 'application/octet-stream', buffer: Buffer.from(zipSync(files)) },
      },
    });
  const contents = {
    '[Content_Types].xml': strToU8('<Types/>'),
    '_rels/.rels': strToU8('<Relationships/>'),
  };
  const doc = { ...contents, 'word/document.xml': strToU8('<w:document/>') };
  const sheet = { ...contents, 'xl/workbook.xml': strToU8('<workbook/>') };
  expect((await upload('fake.docx', sheet)).status()).toBe(400);
  expect(
    (await upload('macro.docx', { ...doc, 'word/vbaProject.bin': strToU8('stub') })).status(),
  ).toBe(400);
  for (const [ext, files, type] of [
    ['zip', { 'notes.md': strToU8('ok') }, 'application/zip'],
    ['docx', doc, 'wordprocessingml'],
    ['xlsx', sheet, 'spreadsheetml'],
  ] as const) {
    const file = (await (await upload('notes.' + ext, files)).json()).data;
    const res = await request.get(file.src);
    expect(res.headers()['content-disposition']).toContain('attachment');
    expect(res.headers()['content-type']).toContain(type);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(
      (await request.delete('/api/admin/attachments/' + file.id, { headers })).ok(),
    ).toBeTruthy();
  }
});

test('GitHub notes are opt-in, configured by an admin, and reject arbitrary hosts', async ({
  request,
  page,
}) => {
  const token = await getAdminToken(request),
    headers = { token };
  const endpoint = '/api/admin/github-notes';
  expect((await request.post(endpoint)).ok()).toBe(false);
  expect(
    (
      await request.put(endpoint, {
        headers,
        data: { repo: 'https://example.org/demo', category: 'Notes' },
      })
    ).status(),
  ).toBe(400);
  await page.addInitScript((t) => localStorage.setItem('token', t), token);
  await page.goto('/admin/article');
  await page.getByTestId('github-notes').click();
  await page.getByTestId('github-repo').fill('Mereithhh/vanblog');
  await page.getByTestId('github-folder').fill('docs/demo');
  await page.getByRole('button', { name: /仅保存|Save settings/ }).click();
  await expect
    .poll(async () => (await (await request.get(endpoint, { headers })).json()).data)
    .toMatchObject({ enabled: false, repo: 'Mereithhh/vanblog', folder: 'docs/demo' });
  if (process.env.VANBLOG_LIVE_NOTES === '1') {
    const run = async () => await (await request.post(endpoint, { headers })).json();
    expect((await run()).data).toMatchObject({ imported: 1, pending: 0 });
    expect((await run()).data).toMatchObject({ imported: 0, pending: 0 });
  }
});

test('rich text paste of 100,000 formatted characters saves without loss', async ({
  page,
  request,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const token = await getAdminToken(request),
    headers = { token };
  await page.addInitScript((t) => localStorage.setItem('token', t), token);
  const { data } = await (
    await request.post('/api/admin/draft', {
      headers,
      data: { title: 'Rich 100k', content: '', category: '技术分享' },
    })
  ).json();
  await page.goto('/admin/editor?type=draft&id=' + data.id);
  await page.getByTestId('mode-rich-btn').click();
  await page.locator('.ProseMirror').first().click();
  await page.evaluate(async () => {
    const p = '一二三四五六七八九十'.repeat(10);
    const html = ('<p><strong>' + p.slice(0, 7) + '</strong>' + p.slice(7) + '</p>').repeat(1000);
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/plain': new Blob([p.repeat(1000)], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      }),
    ]);
  });
  await page.keyboard.press('ControlOrMeta+v');
  await page.keyboard.insertText('终');
  await page.getByTestId('editor-save-btn').click();
  await expect(page.getByTestId('writing-status')).toContainText('已保存');
  const saved = (await (await request.get('/api/admin/draft/' + data.id, { headers })).json()).data
    .content;
  expect(saved).toContain('**一二三四五六七**');
  expect(saved.replace(/[\s*]/g, '') === '一二三四五六七八九十'.repeat(10000) + '终').toBe(true);
});

test('MD import previews a draft before publishing and keeps original metadata', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  await page.addInitScript((t) => localStorage.setItem('token', t), token);
  await page.goto('/admin/article');
  const published: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/api/admin/article')) published.push(r.url());
  });
  const save = page.waitForResponse(
    (r) => r.url().endsWith('/api/admin/draft') && r.request().method() === 'POST',
  );
  await page.locator('input[accept=".md,text/markdown"]').setInputFiles({
    name: 'alias.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(
      '---\ntitle: Migrated\nid: 9876543\nalias: [article-alias]\nupdated: 2026-01-02T04:00:00Z\ncomment: false\n---\nimported\n<!-- more -->\nbody',
    ),
  });
  const post = (await (await save).json()).data;
  expect(post.pathname).toBe('article-alias');
  expect(post.id).not.toBe(9876543);
  expect(post.disableComments).toBe(true);
  expect(new Date(post.updatedAt).toISOString()).toBe('2026-01-02T04:00:00.000Z');
  await expect(page).toHaveURL(/type=draft&id=\d+&preview=1/);
  await expect(page.getByTestId('markdown-preview')).toContainText('body');
  expect(published).toEqual([]);
  await page.getByTestId('editor-publish-draft-btn').click();
  const publish = page.waitForResponse('**/api/admin/draft/publish?*');
  await page.getByTestId('meta-save-btn').click();
  const article = (await (await publish).json()).data;
  expect(new Date(article.updatedAt).toISOString()).toBe('2026-01-02T04:00:00.000Z');
  await page.goto('/post/article-alias');
  await expect(page.locator('.reader-title').first()).toContainText('Migrated');
});

test('backup restore requires confirmation and defaults to the current domain', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  await page.addInitScript((t) => localStorage.setItem('token', t), token);
  const site = '/api/admin/meta/site';
  const headers = { token };
  const getSite = async () => (await (await request.get(site, { headers })).json()).data;
  const current = await getSite();
  const old = 'https://old.example.org';
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/admin/backup/import')) sent.push(r.url());
  });
  const backup = {
    meta: { siteInfo: { ...current, siteName: 'Restored example', baseUrl: old } },
    articles: [],
    drafts: [],
    setting: {},
    static: [],
  };
  try {
    for (const useBackup of [false, true]) {
      await page.goto('/admin/site/setting?tab=backup');
      await page.locator('input[accept="application/json"]').setInputFiles({
        name: 'site.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(backup)),
      });
      const urls = page.locator('input[name="restore-url"]');
      await expect(urls.first()).toBeChecked();
      await expect(page.getByText(old, { exact: true })).toBeVisible();
      if (useBackup) await urls.last().check();
      expect(sent).toHaveLength(useBackup ? 1 : 0);
      await Promise.all([page.waitForEvent('load'), page.getByTestId('confirm-restore').click()]);
      expect(await getSite()).toMatchObject({
        baseUrl: useBackup ? old : current.baseUrl,
        siteName: 'Restored example',
      });
    }
  } finally {
    await request.put(site, { headers, data: current });
  }
});
