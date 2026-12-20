import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import path from 'node:path';
import { getAdminToken, encryptPwd } from './auth-helper';

const { zipSync, strToU8, unzipSync } = createRequire(path.resolve('packages/admin/package.json'))(
  'fflate',
);
const admin = '/api/admin/';
const category = '读写测试';
const image = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test('collaborators only see assigned content, including drafts, counts, link search and publishing', async ({
  request,
}) => {
  const owner = { token: await getAdminToken(request) };
  const account = async (name: string) => {
    const password = encryptPwd(name, 'test-only-42');
    const r = await request.post(admin + 'collaborator', {
      headers: owner,
      data: {
        name,
        nickname: 'Writer',
        password,
        permissions: [
          'article:create',
          'article:update',
          'article:delete',
          'draft:create',
          'draft:publish',
          'draft:update',
          'draft:delete',
        ],
      },
    });
    expect(r.ok()).toBeTruthy();
    const login = await request.post(admin + 'auth/login', { data: { username: name, password } });
    const token = (await login.json()).data.token;
    expect(token).toBeTruthy();
    return { token };
  };
  const a = await account('writerone'),
    b = await account('writertwo');
  const team = (await (await request.get(admin + 'collaborator', { headers: owner })).json()).data;
  const key = team.find((user) => user.name === 'writertwo')._id;
  expect(key).toBeTruthy();
  for (const type of ['article', 'draft']) {
    const base = admin + type;
    const result = await request.post(base, {
      headers: a,
      data: {
        title: 'Scoped ' + type,
        category,
        content: 'test-marker\n<!-- more -->\n',
        hidden: true,
        editors: [key],
      },
    });
    expect(result.ok()).toBeTruthy();
    const item = (await result.json()).data;
    const url = base + '/' + item.id;
    const count = async (headers: any) =>
      (await (await request.get(base + '?page=1&pageSize=10', { headers })).json()).data.total;
    expect(await count(a)).toBe(1);
    expect(await count(b)).toBe(0);
    expect((await request.get(url, { headers: a })).ok()).toBeTruthy();
    expect((await request.get(url, { headers: b })).status()).toBe(403);
    expect((await request.put(url, { headers: b, data: { title: 'Blocked' } })).status()).toBe(403);
    expect((await request.delete(url, { headers: b })).status()).toBe(403);
    if (type === 'draft') {
      expect(
        (await request.post(base + '/publish?id=' + item.id, { headers: b, data: {} })).status(),
      ).toBe(403);
    } else {
      const search = await request.post(base + '/searchByLink', {
        headers: b,
        data: { link: 'test-marker' },
      });
      expect((await search.json()).data).toEqual([]);
      expect((await request.get(base + '/export/markdown-zip', { headers: b })).status()).toBe(403);
      expect((await request.post('/api/mcp', { headers: b, data: {} })).status()).toBe(403);
    }
    const share = await request.put(url, {
      headers: owner,
      data: { editors: [...item.editors, key] },
    });
    expect(share.ok()).toBeTruthy();
    expect(await count(b)).toBe(1);
    expect(
      (await request.put(url, { headers: b, data: { title: 'Shared edit', editors: [] } })).ok(),
    ).toBeTruthy();
    expect((await request.get(url, { headers: a })).ok()).toBeTruthy();
  }
});

test('series, recommendations, per-heading toggles and creating a category while editing', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request),
    headers = { token };
  await page.addInitScript((t) => localStorage.setItem('token', t), token);
  await request.post(admin + 'category', { headers, data: { name: category } });
  const content =
    '## First\n\n### Child\n\ntext\n\n## Last\n\n### End\n\n<!-- more -->\n\n## Third\n\n### Footer';
  const create = async (title: string, chapter: number, extra = {}) =>
    (
      await (
        await request.post(admin + 'article', {
          headers,
          data: { title, category, content, series: 'Guide', chapter, ...extra },
        })
      ).json()
    ).data;
  const slug = 'test-chapter-two-' + Date.now();
  const article = await create('Chapter Two', 2, {
    pathname: slug,
    author: 'Guest',
    authorUrl: '/about',
  });
  await create('Chapter One', 1);
  await create('Further reading', 0, { series: '' });
  await create('Hidden chapter', 3, { hidden: true });
  await create('Protected chapter', 4, { private: true, password: 'local-test' });
  await page.goto('/series');
  const series = page.locator('section').filter({ hasText: 'Chapter Two' }).last();
  await expect(series.locator('li')).toHaveText(['Chapter One', 'Chapter Two']);
  await page.goto('/post/' + slug);
  await expect(page.locator('[data-reading-links]')).toContainText('Further reading');
  await expect(page.locator('.post-card-sub-title a[href="/about"]').first()).toHaveText('Guest');
  const toc = page.locator('#toc-container');
  const button = toc.locator('button[aria-expanded]').first();
  await expect(button).toBeVisible();
  await button.click();
  await expect(toc.locator('a[data-id="Child"]')).toHaveCount(0);
  await button.click();
  await expect(toc.locator('a[data-id="Child"]')).toHaveCount(1);
  await page.goto('/admin/editor?type=article&id=' + article.id);
  await page.getByTestId('editor-meta-btn').click();
  await expect(page.getByTestId('series-name')).toHaveValue('Guide');
  page.once('dialog', (d) => d.accept('行间新分类'));
  await page.getByRole('button', { name: /新建分类|Add category/ }).click();
  await expect(page.getByTestId('meta-category-select')).toHaveValue('行间新分类');
  await page.getByTestId('meta-save-btn').click();
  await expect(page.getByTestId('meta-save-btn')).toHaveCount(0);
});

test('public notes and opt-in root pages preserve reserved routes', async ({ page, request }) => {
  const token = await getAdminToken(request),
    headers = { token };
  await page.addInitScript((t) => localStorage.setItem('token', t), token);
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/admin/moment');
  await page.locator('textarea').first().fill('旅行短记 <b>text</b>');
  await page.getByRole('button', { name: /公开发布|Publish publicly/ }).click();
  await expect(page.locator('p').filter({ hasText: '旅行短记' })).toBeVisible();
  await page.goto('/moment');
  await expect(page.getByText('旅行短记 <b>text</b>')).toBeVisible();
  for (const slug of [
    'now',
    'ads.txt',
    'app-ads.txt',
    'verify_987.txt',
    'Owner.TXT',
    'admin-file.txt',
    'comment-check.txt',
    'ui-test.txt',
    'swagger-check.txt',
    'favicon-proof.txt',
    'robots.txt',
    'llms.txt',
    'llms-full.txt',
    'admin',
    'api',
    'post',
  ]) {
    const result = await request.post(admin + 'customPage', {
      headers,
      data: {
        name: 'alias ' + slug,
        path: '/' + slug,
        type: 'file',
        html: 'alias content',
        shortUrl: true,
      },
    });
    if (!['now', 'ads.txt', 'app-ads.txt', 'verify_987.txt', 'Owner.TXT'].includes(slug)) {
      expect(result.status()).toBe(403);
      continue;
    }
    expect(result.ok()).toBeTruthy();
    const page = await request.get('/' + slug);
    expect(page.headers()['content-type']).toContain(slug === 'now' ? 'text/html' : 'text/plain');
    expect(await page.text()).toBe('alias content');
  }
});

test('preview and import ZIP drafts, export local images, preserve external URLs', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request),
    headers = { token };
  await page.addInitScript((t) => localStorage.setItem('token', t), token);
  const zip = zipSync({
    '笔记/正文.md': strToU8(
      '---\ntitle: ZIP chapter\nalias: zip-chapter\ncomment: false\nupdated: 2025-02-10T04:00:00Z\ncover: ./插图.png\n---\n![local](./插图.png)\n![remote](https://example.org/other.png)\n![lost](missing.png)\n<!-- more -->',
    ),
    '笔记/插图.png': image,
  });
  await page.goto('/admin/article');
  await page.getByTestId('migration-open').click();
  await page
    .getByTestId('migration-file')
    .setInputFiles({ name: 'posts.zip', mimeType: 'application/zip', buffer: Buffer.from(zip) });
  await expect(page.getByText(/^(缺图|Missing).*missing\.png/)).toBeVisible();
  const created = page.waitForResponse(
    (r) => r.url().endsWith('/api/admin/draft') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /保存为新草稿|Save as new drafts/ }).click();
  const draft = (await (await created).json()).data;
  expect(draft.content).toContain('![local](/static/img/');
  expect(draft.content).toContain('https://example.org/other.png');
  expect(draft.pathname).toBe('zip-chapter');
  expect(draft.disableComments).toBe(true);
  expect(new Date(draft.updatedAt).toISOString()).toBe('2025-02-10T04:00:00.000Z');
  expect(draft.cover).toContain('/static/img/');
  const pub = await request.post(admin + 'draft/publish?id=' + draft.id, { headers, data: {} });
  expect(pub.ok()).toBeTruthy();
  expect((await pub.json()).data.cover).toEqual(draft.cover);
  const archive = await request.get(admin + 'article/export/markdown-zip?images=1', { headers });
  const files = unzipSync(await archive.body());
  const name = Object.keys(files).find((p) => p.endsWith('-ZIP chapter.md'))!;
  const raw = Buffer.from(files[name]).toString();
  expect(raw).toContain('![local](./images/');
  const img = raw.match(/!\[local\]\(\.\/([^)]+)\)/)![1];
  expect(
    files[path.posix.join(path.posix.dirname(name), decodeURIComponent(img))].length,
  ).toBeGreaterThan(0);
});

test('attachment validation, download and deletion', async ({ request }) => {
  const headers = { token: await getAdminToken(request) };
  const upload = (text: string) =>
    request.post(admin + 'attachments', {
      headers,
      multipart: {
        file: { name: 'demo.pdf', mimeType: 'application/pdf', buffer: Buffer.from(text) },
      },
    });
  expect((await upload('<html>')).status()).toBe(400);
  const file = (await (await upload('%PDF-1.4\n%%EOF')).json()).data;
  const resp = await request.get(file.src);
  expect(resp.headers()['content-disposition']).toContain('attachment');
  expect((await request.delete(admin + 'attachments/' + file.id, { headers })).ok()).toBeTruthy();
  expect((await request.get(file.src)).status()).toBe(404);
});

test('100k character paste, edit and read back (#141)', async ({ page, request, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const token = await getAdminToken(request);
  await page.addInitScript((value) => localStorage.setItem('token', value), token);
  for (const [kind, content] of [
    [
      'paragraphs',
      ('夜里下了一场雨，天亮后屋檐上的水珠还在滴落。'.repeat(5) + '\n\n')
        .repeat(1000)
        .slice(0, 100000)
        .trim(),
    ],
    ['single-line', '一二三四五六七八九十'.repeat(10000)],
  ]) {
    const { data } = await (
      await request.post('/api/admin/draft', {
        headers: { token },
        data: { title: kind, content: '', category: '技术分享' },
      })
    ).json();
    await page.goto('/admin/editor?type=draft&id=' + data.id);
    await page.locator('[data-testid="codemirror-editor"] .cm-content').first().click();
    await page.evaluate((value) => navigator.clipboard.writeText(value), content);
    await page.keyboard.press('ControlOrMeta+v');
    await expect(page.getByTestId('long-document')).toBeVisible();
    await expect(page.getByTestId('markdown-preview')).toHaveCount(0);
    await page.keyboard.insertText('终');
    await expect(page.getByTestId('writing-status')).toContainText('仅存本机');
    await page.getByTestId('editor-save-btn').click();
    await expect(page.getByTestId('writing-status')).toContainText('已保存');
    const saved = (
      await (await request.get('/api/admin/draft/' + data.id, { headers: { token } })).json()
    ).data.content;
    expect(saved === content + '终').toBe(true);
    await page.getByTestId('layout-split-btn').click();
    await expect(page.getByTestId('markdown-preview')).toContainText('终');
    await expect(page.getByTestId('long-document')).toHaveCount(0);
  }
});

test('nested category links, cycles, parent rename and delete protection', async ({
  request,
  page,
}) => {
  const headers = { token: await getAdminToken(request) };
  const root = admin + 'category';
  const url = (s: string) => root + '/' + encodeURIComponent(s);
  const put = (name: string, data: any) => request.put(url(name), { headers, data });
  const tree = async () => (await (await request.get('/api/public/category-tree')).json()).data;
  for (const name of ['游记', '东南亚', '新加坡']) {
    expect((await request.post(root, { headers, data: { name } })).ok()).toBeTruthy();
    expect(
      (
        await request.post(admin + 'article', {
          headers,
          data: { category: name, title: name + ' · 记事', content: '序章\\n<!-- more -->\\n正文' },
        })
      ).ok(),
    ).toBeTruthy();
  }
  expect((await put('东南亚', { parentName: '游记' })).ok()).toBeTruthy();
  expect((await put('新加坡', { parentName: '东南亚' })).ok()).toBeTruthy();
  expect((await put('游记', { parentName: '新加坡' })).status()).toBe(406);
  expect((await request.delete(url('游记'), { headers })).ok()).toBeFalsy();
  expect((await put('游记', { name: '旅行' })).ok()).toBeTruthy();
  expect(await tree()).toContainEqual({ name: '东南亚', parentName: '旅行' });
  await page.goto('/category/' + encodeURIComponent('东南亚'));
  await expect(page.getByText('↑ 旅行', { exact: true })).toBeVisible();
  await page.getByText('新加坡 →', { exact: true }).click();
  await expect(page.getByText('↑ 东南亚', { exact: true })).toBeVisible();
});
test('imported private drafts require a password and keep their settings', async ({ request }) => {
  const headers = { token: await getAdminToken(request) };
  const data = {
    title: 'Secret draft',
    content: 'intro\\n<!-- more -->\\ntext',
    category,
    private: true,
    hidden: true,
    series: 'Secret series',
    chapter: 2,
    disableComments: true,
  };
  const draft = (await (await request.post(admin + 'draft', { headers, data })).json()).data;
  const url = admin + 'draft/publish?id=' + draft.id;
  expect((await request.post(url, { headers, data: {} })).status()).toBe(400);
  const post = await request.post(url, { headers, data: { password: 'local-test' } });
  expect((await post.json()).data).toMatchObject({
    hidden: true,
    private: true,
    series: 'Secret series',
    chapter: 2,
    disableComments: true,
  });
});

test('narrowing a legacy account keeps its password and revokes full access', async ({
  request,
}) => {
  const headers = { token: await getAdminToken(request) };
  const username = 'legacywriter',
    password = encryptPwd(username, 'local-only-63');
  const login = async () => ({
    token: (
      await (await request.post(admin + 'auth/login', { data: { username, password } })).json()
    ).data.token,
  });
  const created = await request.post(admin + 'collaborator', {
    headers,
    data: { name: username, nickname: 'Old', password, permissions: ['all'] },
  });
  expect(created.ok()).toBeTruthy();
  const old = await login();
  expect((await request.get(admin + 'collaborator', { headers: old })).ok()).toBeTruthy();
  const updated = await request.put(admin + 'collaborator', {
    headers,
    data: { name: username, permissions: ['article:create'] },
  });
  expect(updated.ok()).toBeTruthy();
  expect((await request.get(admin + 'collaborator', { headers: old })).ok()).toBeFalsy();
  const writer = await login();
  expect(writer.token).toBeTruthy();
  expect((await request.get(admin + 'collaborator', { headers: writer })).status()).toBe(403);
  const own = await request.get(admin + 'article?page=1&pageSize=10', { headers: writer });
  expect((await own.json()).data.total).toBe(0);
  const categories = await request.get(admin + 'category/all?detail=true', { headers: writer });
  expect((await categories.json()).data.every((c) => !('password' in c))).toBeTruthy();
});
