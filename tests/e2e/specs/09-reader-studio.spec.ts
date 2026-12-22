import { expect, test, type Page, type APIRequestContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getAdminToken } from './auth-helper';

const themes = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../../docs/public/marketplace/themes.json'), 'utf8'),
).themes as { themeId: string; manifest: { layout: { header: string; shell: string } } }[];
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
    // Playwright starts a new worker after a failed test, while SQLite stays alive.
    const existing = await request.get('/api/public/search', { params: { value: 'C++' } });
    const results = (await existing.json()).data.data as { pathname: string }[];
    if (results.some(article => article.pathname === slug)) return;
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

  test('missing posts, tags and invalid pages return 404, and search matches partial tags', async ({ request }) => {
    for (const route of ['/post/not-a-real-post', '/tag/not-a-real-tag', '/page/1a', '/page/999999']) {
      expect((await request.get(route)).status(), route).toBe(404);
    }
    const result = await request.get('/api/public/search', { params: { value: '++' } });
    expect((await result.json()).data.data).toContainEqual(expect.objectContaining({ pathname: slug }));
  });

  test('hiding views applies to the feed and reader while comments still link to the list', async ({ page, request }) => {
    const token = await getAdminToken(request);
    const headers = { token };
    const route = '/api/admin/meta/site';
    const original = (await (await request.get(route, { headers })).json()).data;
    const setViews = async (showViewCount: string) => {
      const saved = await request.put(route, { headers, data: { ...original, showViewCount } });
      expect(saved.ok()).toBeTruthy();
      await activate(request, token, 'vanblog-v2');
    };
    try {
      await setViews('false');
      await page.goto('/');
      await expect(page.locator('.journal-entry [data-article-viewer]')).toHaveCount(0);
      const link = page.locator(`a[href="${postUrl}#vanblog-comment-list"]`);
      await expect(link).toBeVisible();
      await page.goto(postUrl + '#vanblog-comment-list');
      await expect(page.locator('#vanblog-comment-list')).toBeInViewport();
      await expect(page.locator('[data-article-viewer]')).toHaveCount(0);
    } finally {
      await setViews(original.showViewCount ?? 'true');
    }
  });

  test('collapsed archive years exclude article links from keyboard navigation', async ({ page, request }) => {
    const refresh = await request.get('/api/revalidate', { params: { path: '/timeline' } });
    expect(refresh.ok()).toBeTruthy();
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

  test('wrapped archive titles fit on phones and English counts follow the month', async ({ page, request }) => {
    const refresh = await request.get('/api/revalidate', { params: { path: '/timeline' } });
    expect(refresh.ok()).toBeTruthy();
    await page.setViewportSize({ width: 320, height: 740 });
    await page.addInitScript(() => localStorage.setItem('vanblog_site_locale', 'en'));
    await page.goto('/timeline');
    await expect(page).toHaveTitle(/Archives/);
    await expect(page.locator('main')).not.toContainText(/\b1 (categories|posts|tags|words)\b/i);
    const link = page.locator('[data-timeline-month] a[href="' + postUrl + '"]').first();
    await expect(link).toBeVisible();
    const group = page.locator('[data-timeline-month]').filter({ has: page.locator('a[href="' + postUrl + '"]') });
    await expect(group.locator('button')).toContainText(/\w+\s*\d+ posts?/);
    await expect(group.locator('button')).not.toContainText(/[篇月]/);
    for (const width of [320, 390, 820]) {
      await page.setViewportSize({ width, height: 740 });
      const clipped = await group.locator('a').evaluateAll(links => links.filter(link =>
        link.getBoundingClientRect().bottom > link.closest('[id^="timeline-articles-"]')!.getBoundingClientRect().bottom + 1
      ).length);
      expect(clipped).toBe(0);
      await checkWidth(page);
    }
  });

  test('copies clean article URLs and offers a separate link only for a heading', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(postUrl + '?ref=test#开始');
    const bar = page.locator('.vanblog-share-bar');
    const section = bar.getByRole('button', { name: '复制章节链接' });
    await expect(section).toBeVisible();
    // Capture the selected text without writing the system clipboard.
    await page.evaluate(() => {
      (window as any).copied = [];
      document.execCommand = action => {
        if (action === 'copy') (window as any).copied.push(window.getSelection()?.toString());
        return true;
      };
    });
    await page.locator('.article-credit button').click();
    await bar.getByRole('button', { name: '复制链接', exact: true }).click();
    await section.click();
    const url = new URL(postUrl, page.url()).href;
    expect(await page.evaluate(() => (window as any).copied)).toEqual([url, url, url + '#' + encodeURIComponent('开始')]);
    await page.evaluate(() => { location.hash = 'vanblog-comment-list'; });
    await expect(section).toHaveCount(0);
    await checkWidth(page);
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
    await expect(page.getByRole('dialog').locator('a[href="' + postUrl + '"] mark')).toHaveText('C++');
    await page.route('**/api/public/search?*', route => route.fulfill({
      json: { data: { data: Array.from({ length: 20 }, (_, id) => ({
        id, title: '日记 ' + id, createdAt: '2026-01-01',
      })) } },
    }));
    await input.fill('日记');
    await expect(page.getByRole('dialog').locator('a')).toHaveCount(20);
    await expect(page.getByRole('dialog').locator('a mark')).toHaveCount(20);
    await expect(input).toBeInViewport({ ratio: 1 });
    await page.getByRole('dialog').getByRole('button', { name: '取消', exact: true }).click();
    await expect(opener).toBeFocused();
    await opener.click();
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
          if (manifest.layout.shell === 'motion' && url === '/' && mode === 'light') {
            const journal = page.locator('.motion-journal[data-ready]');
            const stage = journal.locator('.motion-stage');
            const control = stage.locator('[data-toggle-motion]');
            const next = stage.locator('[data-step="1"]');
            const second = journal.locator('article h2 a').nth(1);
            await expect(journal).toHaveAttribute('data-index', '0');
            await expect(stage.locator('.motion-controls')).toHaveCSS('display', 'flex');
            const running = () => stage.evaluate(el => el.getAnimations({ subtree: true })
              .filter(a => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length);
            await expect.poll(running).toBeGreaterThan(0);
            await next.click();
            await expect(journal).toHaveAttribute('data-index', '1');
            await expect(stage.locator('.motion-title')).toHaveAttribute('href', (await second.getAttribute('href'))!);
            await next.press('ArrowLeft');
            await expect(journal).toHaveAttribute('data-index', '0');
            if (themeId === 'film-arc') {
              const deck = await stage.locator('.film-deck').boundingBox();
              const mid = deck!.x + deck!.width / 2;
              await page.mouse.move(mid, deck!.y + 100);
              await page.mouse.down();
              await page.mouse.move(mid - 85, deck!.y + 100, { steps: 10 });
              await page.mouse.up();
              await expect(journal).toHaveAttribute('data-index', '1');
            }
            if (themeId === 'star-atlas') {
              await stage.locator('.atlas-point').nth(1).click();
              await expect(journal).toHaveAttribute('data-index', '1');
              await expect(stage.locator('.atlas-point small').nth(1)).toHaveText(await second.textContent() || '');
            }
            if (themeId === 'pixel-transit') {
              const line = stage.getByRole('slider');
              await line.press('ArrowRight');
              await expect(journal.locator('.ticket-stub:visible')).toHaveText('02');
              await expect(line).toHaveValue('1');
              const city = (await stage.locator('.pixel-city').boundingBox())!;
              await page.mouse.click(city.x + 5, city.y + 25);
              await expect(line).toHaveValue('0');
            }
            if (themeId === 'airmail') {
              await stage.locator('.mail-index button').nth(1).click();
              await expect(journal.locator('article:visible')).toHaveCount(1);
              await expect(second).toBeVisible();
              await stage.locator('.mail-index button').nth(1).press('Home');
              await expect(stage.locator('.mail-index button').first()).toBeFocused();
              await expect(journal.locator('.mail-stamp:visible')).toHaveText('01');
            }
            if (themeId === 'vinyl-room') {
              const disc = (await stage.locator('.record-disc').boundingBox())!;
              const radius = disc.width / 2;
              await page.mouse.move(disc.x + radius, disc.y + radius * .28);
              await page.mouse.down();
              await page.mouse.move(disc.x + radius * 1.72, disc.y + radius, { steps: 10 });
              await page.mouse.up();
              await expect(journal).toHaveAttribute('data-index', '1');
            }
            await control.click();
            await expect(control).toHaveAttribute('aria-pressed', 'true');
            await expect.poll(running).toBe(0);
            await control.click();
            await expect.poll(running).toBeGreaterThan(0);
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await expect(control).toBeHidden();
            await expect.poll(running).toBe(0);
            await next.press('Home');
            await next.press('ArrowRight');
            await expect(journal).toHaveAttribute('data-index', '1');
            await page.emulateMedia({ reducedMotion: 'no-preference' });
          }
          if (themeId === 'research-folio' && url === '/') {
            await expect(page.locator('.research-bio h1')).toBeVisible();
            await expect(page.locator('[data-section="researchNotes"]')).toBeVisible();
          }
          const viewports = themeId === 'vanblog-v2' && url === '/'
            ? [...sizes, { width: 767, height: 1024 }, { width: 768, height: 1024 }]
            : sizes;
          for (const size of viewports) {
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
                const index = page.locator('.motion-directory');
                if (await index.count()) {
                  await expect(page.locator('.motion-selection .motion-title')).toBeVisible();
                  await index.locator('summary').click();
                  await expect(index.locator('.journal-entry').first()).toBeVisible();
                  await index.locator('summary').click();
                } else if (manifest.layout.shell === 'motion') {
                  await expect(page.locator('.journal-entry[data-current] h2 a')).toBeVisible();
                } else {
                  await expect(page.locator('.journal-entry').first()).toBeVisible();
                }
                await expect(page.locator('.journal')).not.toContainText(/:::info|<br\//);
              }
              if (themeId === 'vanblog-v2') {
                const stream = page.locator('.studio-feed .journal-stream');
                const entries = stream.locator('> .journal-entry');
                const first = entries.first();
                const author = page.locator('#author-card');
                await expect(header.locator('.edition-brand span')).toBeVisible();
                await expect(page.locator('.journal-mast, .journal-cover svg')).toHaveCount(0);
                await expect(first.locator('h2')).toHaveCSS('text-align', 'center');
                await expect(stream).toHaveCSS('grid-template-columns', /^\d+(?:\.\d+)?px$/);
                await expect(entries.nth(1)).toBeVisible();
                const card = (await first.boundingBox())!;
                const second = (await entries.nth(1).boundingBox())!;
                expect(second.x).toBeCloseTo(card.x, 0);
                expect(second.y).toBeGreaterThanOrEqual(card.y + card.height);
                const profile = (await author.boundingBox())!;
                if (size.width >= 1024) expect(profile.x).toBeGreaterThan(card.x + card.width);
                else expect(profile.y).toBeGreaterThanOrEqual(second.y + second.height);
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

  test('Photo Journal browses public photos and keeps the text index when images fail', async ({ page, request }) => {
    const token = await getAdminToken(request);
    const headers = { token };
    const ids: number[] = [];
    const pictures = ['rain', 'ride', 'broken', 'private'];
    const loaded: string[] = [];
    await page.route('**/photo-test/*.webp', route => {
      const file = route.request().url().split('/').pop()!;
      loaded.push(file);
      if (file === 'broken.webp' || file === 'private.webp') return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ path: path.resolve(__dirname, '../../../scripts/fixtures/photo-journal', file) });
    });
    try {
      for (const picture of pictures) {
        const response = await request.post('/api/admin/article', { headers, data: {
          title: '影记 ' + picture, pathname: 'journal-' + picture, category: '技术分享',
          cover: '/photo-test/' + picture + '.webp', content: '影像摘要\n\n## 拍摄笔记\n\n正文',
          ...(picture === 'private' ? { private: true, password: 'preview-test' } : {}),
        } });
        const id = (await response.json()).data?.id;
        expect(id).toBeTruthy();
        ids.push(id);
      }
      await activate(request, token, 'photo-journal');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const stage = page.locator('.photo-stage[data-ready]');
      await expect(stage.locator('figure:visible')).toHaveCount(2);
      expect(loaded).not.toContain('private.webp');
      await expect(page.locator('.photo-index')).toContainText('影记 broken');
      await expect(stage.locator('output')).toHaveText('01 / 02');
      await stage.locator('.photo-strip').press('ArrowRight');
      await expect(stage.locator('output')).toHaveText('02 / 02');
      await stage.locator('.photo-expand').click();
      await expect(stage.locator('dialog img')).toHaveCSS('object-fit', 'contain');
      await page.keyboard.press('Escape');
      await checkWidth(page);
      const row = page.locator('.photo-index article').filter({ hasText: '影记 ride' });
      await row.locator('summary').click();
      await expect(row.locator('p')).toContainText('影像摘要');
      await row.locator('h3 a').click();
      await expect(page.locator('.reader-title')).toHaveText('影记 ride');
      await expect(page.locator('[data-article-cover] img')).toHaveCSS('object-fit', 'contain');
    } finally {
      for (const id of ids) await request.delete('/api/admin/article/' + id, { headers });
      await activate(request, token, 'vanblog-v2');
    }
  });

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
