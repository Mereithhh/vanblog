import { expect, test, type Page, type APIRequestContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getAdminToken } from './auth-helper';

const themes = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../../docs/public/marketplace/themes.json'), 'utf8'),
).themes as { themeId: string; manifest: { layout: { header: string } } }[];
const sizes = [
  { width: 360, height: 800 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];
const slug = 'reader-layout-check';
const postUrl = '/post/' + slug;

async function checkWidth(page: Page) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow, page.url() + ' at ' + page.viewportSize()?.width).toBeLessThanOrEqual(1);
}

async function activate(request: APIRequestContext, token: string, id: string) {
  const res = await request.post('/api/admin/theme/' + id + '/activate', { headers: { token } });
  expect(res.ok()).toBeTruthy();
  for (const route of ['/', postUrl]) {
    const refresh = await request.get('/api/revalidate', { params: { path: route } });
    expect(refresh.ok(), 'Revalidate ' + route).toBeTruthy();
  }
}

test.describe('09 - Reader and Studio at phone, tablet and desktop widths', () => {
  test.beforeAll(async ({ request }) => {
    const token = await getAdminToken(request);
    const res = await request.post('/api/admin/article', {
      headers: { token },
      data: {
        title: '在一篇长文章里验证目录、代码换行和横向滚动 · ' + 'long-title-'.repeat(7),
        category: '技术分享',
        tags: ['VanBlog', 'Mobile', 'C++'],
        pathname: slug,
        content: [
          ':::info{title="说明"}\n访问 https://blog-demo.mereith.com<br/>\n:::',
          '<!-- more -->',
          '## 开始',
          '```ts\nconst text = "' + 'x'.repeat(260) + '";\n```',
          '| Name | URL |\n| --- | --- |\n| VanBlog | https://blog-demo.mereith.com |',
          ...Array.from({ length: 30 }, (_, i) => '## 第 ' + (i + 1) + ' 章\n\n' + '这是正文。'.repeat(50)),
        ].join('\n\n'),
      },
    });
    expect((await res.json()).data?.id).toBeTruthy();
  });

  test.afterAll(async ({ request }) => {
    await activate(request, await getAdminToken(request), 'vanblog-v2');
  });

  test('the server sends readable HTML and a working mobile menu before the JS bundles', async ({ page, request }) => {
    await activate(request, await getAdminToken(request), 'vanblog-v2');
    await page.setViewportSize({ width: 390, height: 844 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && /hydration|Minified React error/.test(message.text())) errors.push(message.text());
    });
    let resume!: () => void;
    const gate = new Promise<void>(resolve => { resume = resolve; });
    await page.route('**/_next/static/**/*.js', async route => {
      await gate;
      await route.continue();
    });
    const menu = page.locator('button[aria-controls="nav-mobile"]');
    const panel = page.locator('#nav-mobile');
    try {
      await page.goto(postUrl, { waitUntil: 'commit' });
      await expect(page.locator('.post-content .code-copy-btn').first()).toBeVisible();
      await expect(page.locator('head style[data-n-href]').first()).toBeAttached();
      await expect(page.locator('head link[rel="stylesheet"][href^="/_next/static/css/"]')).toHaveCount(0);
      await expect(page.locator('.post-content h2')).toHaveCount(31);
      await expect(page.locator('#toc-container .title-anchor')).toHaveCount(31);
      await menu.click();
      await expect(panel).toHaveJSProperty('open', true);
      await panel.locator('.vb-drawer-close').click();
      await expect(panel).toHaveJSProperty('open', false);
      await menu.click();
      await expect(panel).toHaveJSProperty('open', true);
      expect(await page.evaluate(() => Boolean((window as any).next))).toBe(false);
    } finally {
      resume();
    }
    // Dismiss at the earliest opportunity. Waiting for unrelated API calls
    // can hide the frame where the native dialog hands off to React.
    await page.waitForLoadState('load');
    await expect(panel).toHaveJSProperty('open', true);
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await expect(page.locator('[data-article-viewer]').first()).toHaveAttribute('aria-busy', 'false');
    await expect(panel).toHaveJSProperty('open', false);
    await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
    await menu.click();
    await expect(panel).toHaveJSProperty('open', true);
    await panel.locator('a[href="/timeline"]').first().click();
    await expect(page).toHaveURL(/\/timeline$/);
    expect(errors).toEqual([]);
  });

  test('view and comment counts resolving separately keep the article in place', async ({ page, request }) => {
    await activate(request, await getAdminToken(request), 'vanblog-v2');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(postUrl);
    const meta = page.locator('[data-post-type="article"] .post-card-sub-title');
    await expect(meta.locator('[data-article-viewer]')).toHaveAttribute('aria-busy', 'false');
    await expect(meta.locator('.waline-comment-count')).toBeAttached();
    const positions = await meta.evaluate(el => {
      const views = el.querySelector('[data-article-viewer]')!;
      const comments = el.querySelector('.waline-comment-count')!;
      const article = document.querySelector('.post-content')!;
      return [['...', '...'], ['10', '...'], ['10', '1'], ['9999', '999']].map(([a, b]) => {
        views.textContent = a;
        comments.textContent = b;
        return [views.getBoundingClientRect().width, comments.getBoundingClientRect().width,
          article.getBoundingClientRect().top];
      });
    });
    for (const [views, comments, top] of positions) {
      // Chromium can round 3ch and three tabular digits 1/64 CSS pixel apart.
      expect(views).toBeCloseTo(positions[0][0], 1);
      expect(comments).toBeCloseTo(positions[0][1], 1);
      expect(top).toBe(positions[0][2]);
    }
    await checkWidth(page);
  });

  test('collapsed archive years exclude article links from keyboard navigation', async ({ page }) => {
    await page.goto('/timeline');
    await expect(page.locator('#nav button[aria-label="切换主题"]')).toBeVisible();
    const year = page.locator('button[aria-controls^="timeline-articles-"]').first();
    if (await year.getAttribute('aria-expanded') !== 'true') await year.click();
    const panel = page.locator('[id^="timeline-articles-"]').first();
    await expect(panel).toHaveJSProperty('inert', false);
    await year.click();
    await expect(panel).toHaveJSProperty('inert', true);
    await page.keyboard.press('Tab');
    await expect(panel.locator('a:focus')).toHaveCount(0);
    await year.click();
    await page.keyboard.press('Tab');
    await expect(panel.locator('a').first()).toBeFocused();
  });

  test('literal search and narrow landscape results, with recovery after a failed request', async ({ page, request }) => {
    await activate(request, await getAdminToken(request), 'vanblog-v2');
    await page.setViewportSize({ width: 667, height: 320 });
    await page.goto('/');
    const opener = page.locator('#nav button[aria-label="搜索"]');
    await opener.click();
    const input = page.getByRole('searchbox');
    await page.route('**/api/public/search?*', route => route.abort(), { times: 1 });
    await input.fill('C++');
    await page.getByRole('button', { name: '重试' }).click();
    await expect(page.getByRole('dialog').locator('a[href="' + postUrl + '"]')).toBeVisible();
    await page.route('**/api/public/search?*', route => route.fulfill({
      json: { data: { data: Array.from({ length: 20 }, (_, id) => ({
        id, title: '日记 ' + id, createdAt: '2026-01-01',
      })) } },
    }));
    await input.fill('日记');
    await expect(page.getByRole('dialog').locator('a')).toHaveCount(20);
    await expect(input).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
  });

  for (const { themeId, manifest } of themes) {
    test(themeId + ' home and post, light and dark', async ({ page, request }, info) => {
      test.setTimeout(120000);
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      await activate(request, await getAdminToken(request), themeId);
      for (const mode of ['light', 'dark']) {
        await page.goto('/');
        await page.evaluate(value => localStorage.setItem('theme', value), mode);
        for (const url of ['/', postUrl]) {
          await page.goto(url);
          await expect(page.locator('html')).toHaveClass(new RegExp('\\b' + mode + '\\b'));
          await expect(page.locator('main[data-vanblog-theme]')).toHaveAttribute('data-vanblog-theme', themeId);
          const header = page.locator('#nav');
          await expect(header).toHaveAttribute('data-header', manifest.layout.header);
          if (themeId === 'research-folio' && url === '/') {
            await expect(page.locator('.research-bio h1')).toBeVisible();
            await expect(page.locator('[data-section="researchNotes"]')).toBeVisible();
          }
          for (const size of sizes) {
            await page.setViewportSize(size);
            await checkWidth(page);
            const menu = header.locator('[aria-controls="nav-mobile"]');
            if (size.width < 1024) {
              await expect(menu).toBeVisible();
              if (size.width === 360 && mode === 'light' && url === '/') {
                await menu.click();
                await expect(menu).toHaveAttribute('aria-expanded', 'true');
                await expect(page.locator('#nav-mobile a[href="/timeline"]').first()).toBeVisible();
                const panel = page.locator('#nav-mobile');
                await expect(panel).toHaveJSProperty('open', true);
                await expect(panel.locator('.vb-drawer-close')).toBeFocused();
                await expect(panel.locator('a[aria-current="page"]').first()).toBeVisible();
                await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
                await page.keyboard.press('Shift+Tab');
                await expect(panel.locator('a').last()).toBeFocused();
                await page.keyboard.press('Tab');
                await expect(panel.locator('.vb-drawer-close')).toBeFocused();
                await page.keyboard.press('Escape');
                await expect(menu).toBeFocused();
                await expect(menu).toHaveAttribute('aria-expanded', 'false');
              }
            } else {
              await expect(menu).toBeHidden();
              await expect(header.locator('a[href="/timeline"]').first()).toBeVisible();
              if (themeId === 'next-scholar' && size.width === 1440) {
                const rail = await header.boundingBox();
                const main = await page.locator('main').boundingBox();
                expect(rail!.x + rail!.width).toBeLessThanOrEqual(main!.x + 1);
              }
            }
            await expect(header.locator('button[aria-label="搜索"]')).toBeVisible();
            if (url === '/') {
              if (themeId !== 'default') {
                await expect(page.locator('.journal-entry').first()).toBeVisible();
                await expect(page.locator('.journal')).not.toContainText(/:::info|<br\//);
              }
              if (themeId === 'vanblog-v2') {
                const first = page.locator('.journal-entry').first();
                const author = page.locator('#author-card');
                await expect(header.locator('.edition-brand span')).toBeVisible();
                await expect(page.locator('.journal-mast, .journal-cover svg')).toHaveCount(0);
                await expect(first.locator('h2')).toHaveCSS('text-align', 'center');
                const card = (await first.boundingBox())!;
                const profile = (await author.boundingBox())!;
                if (size.width >= 1024) expect(profile.x).toBeGreaterThan(card.x + card.width);
                else expect(profile.y).toBeGreaterThanOrEqual(card.y + card.height);
              }
              if (size.width === 1440) {
                await info.attach(themeId + '-' + mode + '.png', {
                  body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png',
                });
              }
              continue;
            }

            await expect(page.locator('.reader-title')).toContainText('long-title-');
            const box = await page.locator('[data-post-type="article"] > .post-card').evaluate(card => {
              const outer = card.getBoundingClientRect();
              const body = card.querySelector<HTMLElement>('.post-content .markdown-body')!;
              const inner = body.getBoundingClientRect();
              return {
                left: inner.left - outer.left, right: outer.right - inner.right,
                background: getComputedStyle(body).backgroundColor,
                clipped: body.scrollWidth - body.clientWidth,
              };
            });
            expect(box.left).toBeGreaterThanOrEqual(16);
            expect(Math.abs(box.left - box.right)).toBeLessThan(2);
            expect(box.background).toEqual('rgba(0, 0, 0, 0)');
            expect(box.clipped).toBeLessThanOrEqual(1);
            const toc = page.locator('#toc-container');
            if (size.width >= 1024) {
              await expect(toc).toBeVisible();
              expect(await toc.evaluate(el => el.getBoundingClientRect().right <=
                el.closest('.vanblog-sider')!.getBoundingClientRect().right + 1)).toBe(true);
            } else {
              await expect(toc).toBeHidden();
              const overflow = await page.locator('html').evaluate(el => el.style.overflow);
              await page.locator('[data-toc-fab]').click();
              await expect(page.locator('[data-toc-drawer]')).toBeVisible();
              await expect(page.locator('[data-toc-drawer] .title-anchor.active')).toHaveCount(1);
              await expect(page.locator('[data-toc-drawer] .vb-drawer-close')).toBeFocused();
              await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
              await page.keyboard.press('Escape');
              await expect.poll(() => page.locator('html').evaluate(el => el.style.overflow)).toBe(overflow);
              await expect(page.locator('[data-toc-drawer]')).toHaveCount(0);
              await expect(page.locator('[data-toc-fab]')).toBeFocused();
            }
          }
          if (url === postUrl && themeId === 'vanblog-v2') {
            await page.locator('#toc-container .title-anchor').nth(8).click();
            await expect.poll(() => page.locator('.post-content h2').nth(8).evaluate(el =>
              Math.abs(el.getBoundingClientRect().top - 56))).toBeLessThan(10);
          }
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test('Mobile drawers dismiss and follow a deep section without losing the reading position', async ({ page, request }) => {
    await activate(request, await getAdminToken(request), 'vanblog-v2');
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(postUrl);
    const menu = page.locator('[aria-controls="nav-mobile"]');
    const panel = page.locator('#nav-mobile');
    await menu.click();
    await expect(panel).toBeVisible();
    await page.mouse.click(334, 300);
    await expect(menu).toBeFocused();
    await menu.click();
    await expect(panel).toHaveJSProperty('open', true);
    await page.setViewportSize({ width: 1024, height: 720 });
    await expect(panel).toHaveJSProperty('open', false);
    await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
    await page.setViewportSize({ width: 360, height: 640 });
    const fab = page.locator('[data-toc-fab]');
    await fab.click();
    const section = page.locator('[data-toc-drawer] .title-anchor').nth(23);
    await section.click();
    await expect(fab).toBeFocused();
    await expect.poll(() => page.locator('.post-content h2').nth(23).evaluate(el =>
      Math.abs(el.getBoundingClientRect().top - 56))).toBeLessThan(10);
    await fab.click();
    await expect(section).toHaveAttribute('aria-current', 'true');
    await expect(section).toBeInViewport();
    await page.locator('[data-toc-drawer] .vb-drawer-close').click();
    await expect(fab).toBeFocused();
  });

  test('Studio fits a site name and ten mixed menu links on desktop without an orphan row', async ({ page, request }) => {
    await activate(request, await getAdminToken(request), 'vanblog-v2');
    await page.goto(postUrl);
    const header = page.locator('#nav[data-header="studio"]');
    await expect(header).toBeVisible();
    await header.evaluate(el => {
      el.querySelector('.edition-brand span')!.textContent = "Example's Blog";
      const list = el.querySelector('.edition-links > ul')!;
      const template = list.querySelector('li.nav-item')!;
      const names = ['首页', '标签', '分类', '时间线', '友链', '关于', '工具站', '知识库', 'VPS 折腾手册', 'AI 绘图'];
      list.replaceChildren(...names.map((name, i) => {
        const li = template.cloneNode(true) as HTMLLIElement;
        const a = li.querySelector('a')!;
        if (i < 6) {
          a.querySelector('div')!.textContent = name;
        } else {
          a.className = 'h-full flex items-center px-2 xl:px-4';
          a.textContent = name;
        }
        return li;
      }));
    });
    for (const width of [1440, 1280, 1120, 1024, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await checkWidth(page);
      const metrics = await header.evaluate(el => {
        const items = [...el.querySelectorAll<HTMLElement>('.edition-links > ul > li')].filter(li => li.offsetWidth);
        const name = el.querySelector<HTMLElement>('.edition-brand span')!;
        return {
          count: items.length,
          rows: new Set(items.map(li => li.offsetTop)).size,
          nameLines: Math.round(name.offsetHeight / parseFloat(getComputedStyle(name).lineHeight)),
        };
      });
      expect(metrics, 'Studio at ' + width).toEqual({
        count: width >= 1024 ? 10 : 0,
        rows: width >= 1024 ? 1 : 0,
        nameLines: 1,
      });
    }
  });

  test('fixed decorations from the customization guide stay clear of narrow pages', async ({ page }) => {
    await page.goto('/about');
    await page.evaluate(() => {
      const legacy = document.createElement('div');
      legacy.id = 'sakana-widget';
      legacy.style.cssText = 'position: fixed; bottom: 20px; right: 40px';
      legacy.textContent = 'Desktop widget';
      const custom = legacy.cloneNode(true) as HTMLElement;
      custom.id = 'another-widget';
      custom.dataset.vanblogDesktopOnly = '';
      document.body.append(legacy, custom);
    });
    for (const size of [sizes[3], sizes[0], sizes[2], sizes[3]]) {
      await page.setViewportSize(size);
      for (const id of ['#sakana-widget', '#another-widget']) {
        await expect(page.locator(id)).toBeVisible({ visible: size.width >= 1280 });
      }
    }
  });

  test('about and friend links inherit each theme surface, including nested Markdown and missing avatars', async ({ page, request }) => {
    test.setTimeout(180000);
    const token = await getAdminToken(request);
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.addInitScript(value => localStorage.setItem('token', value), token);
    const about = await request.put('/api/admin/meta/about', {
      headers: { token },
      data: { content: '## 简介\n\n这是端到端测试站点。\n\n- 欢迎阅读\n- 访问友链' },
    });
    expect((await about.json()).statusCode).toBe(200);
    await page.route('**/logo.svg', route => route.fulfill({ status: 404, body: '' }));
    for (const { themeId, manifest } of themes) {
      await activate(request, token, themeId);
      for (const route of ['/about', '/link']) {
        const refresh = await request.get('/api/revalidate', { params: { path: route } });
        expect(refresh.ok()).toBeTruthy();
        await page.goto(route);
        await expect(page.locator('#nav')).toHaveAttribute('data-header', manifest.layout.header);
        const blocks = page.locator('main .markdown-body');
        await expect(blocks.first()).toBeVisible();
        if (route === '/about') {
          await expect(page.locator('.post-edit')).toBeVisible();
          await expect(page.locator('#author-card .profile-initial')).toHaveText('E');
        }
        for (const mode of ['light', 'dark']) {
          if (!await page.locator('html').evaluate((el, m) => el.classList.contains(m), mode)) {
            await page.evaluate(value => localStorage.setItem('theme', value), mode);
            await page.reload();
          }
          await expect(page.locator('html')).toHaveClass(new RegExp('\\b' + mode + '\\b'));
          await expect(blocks.first()).toBeVisible();
          for (const size of [sizes[0], sizes[3]]) {
            await page.setViewportSize(size);
            await checkWidth(page);
            const bad = await blocks.evaluateAll(nodes => nodes.filter(node =>
              getComputedStyle(node).backgroundColor !== 'rgba(0, 0, 0, 0)' ||
              node.scrollWidth > node.clientWidth + 1
            ).length);
            expect(bad, [themeId, route, mode, size.width].join(' ')).toBe(0);
            expect(await page.locator('body').evaluate(el => el.getBoundingClientRect().height >= innerHeight - 1)).toBe(true);
          }
        }
      }
    }
    expect(errors).toEqual([]);
  });

  for (const size of sizes) {
    test('admin navigation and editor at ' + size.width, async ({ page, request }) => {
      test.setTimeout(120000);
      const errors: string[] = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.setViewportSize(size);
      await page.addInitScript(token => localStorage.setItem('token', token), await getAdminToken(request));
      const routes = ['welcome', 'article', 'draft', 'static/img', 'site/comment', 'site/theme',
        'site/plugin', 'site/setting', 'site/data', 'site/template', 'site/customPage', 'site/pipeline',
        'site/log', 'about', 'editor'];
      for (const route of routes) {
        await page.goto('/admin/' + route);
        await expect(page.locator('main')).toBeVisible();
        await expect(page).toHaveURL(new RegExp('/admin/' + route + '(?:[?#]|$)'));
        await checkWidth(page);
      }
      const editor = page.getByTestId('codemirror-editor');
      await expect(editor).toBeVisible();
      await expect(page.getByTestId('editor-save-btn')).toBeInViewport();
      if (size.width < 768) {
        await editor.locator('.cm-content').click();
        await page.keyboard.insertText('Preview on a phone');
        await page.getByTestId('mobile-preview').click();
        await expect(page.getByTestId('markdown-preview')).toContainText('Preview on a phone');
        await expect(editor).toBeHidden();
        await page.getByTestId('mobile-preview').click();
        await expect(editor).toContainText('Preview on a phone');
      } else {
        await expect(page.getByTestId('markdown-preview')).toBeVisible();
      }
      await page.getByTestId('editor-geo-btn').click();
      await expect(page.getByTestId('geo-audit-panel')).toBeInViewport();
      await checkWidth(page);
      if (size.width < 1280) {
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('geo-audit-panel')).toHaveCount(0);
      }
      expect(errors).toEqual([]);
    });
  }
});
