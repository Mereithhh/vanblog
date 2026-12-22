import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../../..');
const dist = path.join(root, 'docs/dist');
const version = require('../../../package.json').version;
const featured = [
  'vanblog-v2', 'pixel-transit', 'vinyl-room', 'photo-journal',
  'paper-harbor', 'star-atlas', 'film-arc', 'airmail',
];
const hasPreview = process.env.CI || existsSync(path.join(dist, 'theme-preview.html'));

test('the release, bilingual guides and marketplace listings agree', () => {
  const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
  for (const file of ['README.md', 'README.zh-CN.md', 'docs/README.md', 'docs/en/README.md']) {
    expect(read(file), file).toContain('/releases/tag/v' + version);
  }
  for (const file of ['CHANGELOG.md', 'docs/changelog.md']) {
    expect(read(file).match(/^## \[([\d.]+)\]/m)?.[1], file).toBe(version);
  }
  for (const kind of ['themes', 'plugins']) {
    const catalog = JSON.parse(read('docs/public/marketplace/' + kind + '.json'));
    for (const prefix of ['', 'en/']) {
      const guide = read('docs/' + prefix + 'marketplace/' + kind + '.md');
      if (kind === 'themes') {
        const ids = catalog.themes.map((t: { themeId: string }) => t.themeId);
        expect(ids.slice(0, featured.length)).toEqual(featured);
        expect(guide.split('\n').filter(line => line.startsWith('| ') && line.includes('`'))
          .map(line => line.split('`')[1])).toEqual(ids);
      }
      for (const item of catalog[kind]) {
        const copy = prefix ? item.manifest.i18n.en : item;
        const row = guide.split('\n').find(line => line.includes('`' + (item.themeId || item.pluginId) + '`'));
        expect(row).toContain(copy.name);
        expect(row).toContain(copy.description);
      }
    }
  }
});

test('Pages serves interactive theme HTML and rejects the SPA fallback for missing assets', async () => {
  const { default: worker } = await import('../../../docs/cloudflare/_worker.js');
  const env = { ASSETS: { fetch: async () => new Response('<html>', { headers: { 'Content-Type': 'text/html' } }) } };
  const fetchAsset = (file: string) => worker.fetch(new Request('https://vanblog.mereith.com/assets/themes/' + file), env);
  for (const id of featured.slice(1)) {
    for (const suffix of ['.html?mode=dark', '?mode=dark']) {
      const response = await fetchAsset(id + suffix);
      expect(response.status, id).toBe(200);
      expect(response.headers.get('Cache-Control')).toContain('max-age=60');
    }
  }
  for (const missing of ['missing.html', 'missing', 'pixel-transit-light.webp', 'airmail.js']) {
    expect((await fetchAsset(missing)).status, missing).toBe(404);
  }
});

test('blog links share the matching language, article and current screenshot without JavaScript', () => {
  test.skip(!process.env.CI && !existsSync(path.join(dist, 'index.html')), 'Build docs using pnpm docs:build');
  for (const prefix of ['', 'en/']) {
    for (const slug of ['blog', 'blog/vanblog-2-6']) {
      const html = readFileSync(path.join(dist, prefix + slug, 'index.html'), 'utf8');
      const url = 'https://vanblog.mereith.com/' + prefix + slug;
      expect(html).toContain('<link rel="canonical" href="' + url + '"');
      expect(html).toContain('property="og:image" content="https://vanblog.mereith.com/assets/v2/admin-editor-light.webp?v=' + version + '"');
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
      expect(schema.url).toBe(url);
      expect(schema['@type']).toBe(slug === 'blog' ? 'Blog' : 'BlogPosting');
      expect(schema.headline).toContain(prefix ? 'VanBlog' : slug === 'blog' ? '官方博客' : '游记');
    }
  }
});

test('the reading update has bilingual share cards and a public URL', () => {
  test.skip(!process.env.CI && !existsSync(path.join(dist, 'index.html')), 'Build docs using pnpm docs:build');
  for (const prefix of ['', 'en/']) {
    const slug = prefix + 'blog/vanblog-2-8-1';
    const html = readFileSync(path.join(dist, slug, 'index.html'), 'utf8');
    expect(html).toContain('rel="canonical" href="https://vanblog.mereith.com/' + slug + '"');
    expect(html).toContain('property="og:type" content="article"');
    expect(html).toContain('article-reader-light.webp?v=' + version);
    expect(html).toContain('436');
  }
});

test('the Agent and editor guides have their own bilingual share previews', () => {
  test.skip(!process.env.CI && !existsSync(path.join(dist, 'index.html')), 'Build docs using pnpm docs:build');
  for (const prefix of ['', 'en/']) {
    for (const slug of ['features/ai-mcp', 'features/editor']) {
      const html = readFileSync(path.join(dist, prefix + slug, 'index.html'), 'utf8');
      expect(html).toContain('rel="canonical" href="https://vanblog.mereith.com/' + prefix + slug + '"');
      expect(html).toContain('"@type":"WebPage"');
      expect(html).toContain(slug === 'features/ai-mcp' ? 'VanBlog Agent' : 'admin-editor-light.webp');
    }
  }
});

for (const width of [320, 360, 820, 1024, 1440]) {
  test('10 - bilingual docs, navigation, search and galleries at ' + width, async ({ page }) => {
    test.setTimeout(120000);
    test.skip(!process.env.CI && !existsSync(path.join(dist, 'index.html')), 'Build docs using pnpm docs:build');
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
    // Serve the built SPA and local assets from disk without a second web server.
    await page.route('https://docs.vanblog.test/**', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(dist, '.' + url.pathname);
      const asset = file.startsWith(dist + path.sep) && path.extname(file) && existsSync(file);
      const home = url.pathname.startsWith('/en/') ? 'en/index.html' : 'index.html';
      return route.fulfill({ path: asset ? file : path.join(dist, home) });
    });
    await page.setViewportSize({ width, height: 900 });
    for (const prefix of ['', '/en']) {
      for (const route of ['/', '/guide/get-started', '/advanced/migrate', '/marketplace/themes', '/marketplace/plugins']) {
        await page.goto('https://docs.vanblog.test' + prefix + route);
        const content = (route === '/guide/get-started' || route === '/advanced/migrate') ? page.getByTestId('doc-article-content') : page.locator('main h1').first();
        await expect(content).toBeVisible();
        if (route === '/advanced/migrate') {
          const ghost = content.getByRole('button', { name: /Ghost/ });
          const first = content.getByRole('checkbox').first();
          await expect(content).toContainText('WordPress');
          await ghost.click();
          await expect(ghost).toHaveAttribute('aria-pressed', 'true');
          await expect(content.locator('a[download]')).toHaveAttribute('href', '/migration/ghost.json');
          if (width === 360 || width === 1440) {
            if (width === 360) await content.getByRole('button', {name: /查看迁移清单|View checklist/}).click();
            await first.check();
            await page.reload();
            await expect(first).toBeChecked();
            await content.getByRole('button', { name: /Markdown/ }).click();
            await expect(first).not.toBeChecked();
            await expect(content).toContainText('source/_posts');
            await ghost.click();
            await content.getByRole('button', {name: /重置|Reset/}).click();
            await expect(first).not.toBeChecked();
            await content.getByRole('link', {name: /完整文档|Full guide/}).click();
            await expect(content.locator('h2')).toHaveCount(7);
            await page.getByRole('link',{name: /返回交互式迁移指南|Interactive migration guide/}).click();
            await expect(ghost).toHaveAttribute('aria-pressed','true');
          }
        }
        if (route === '/marketplace/themes') {
          await expect(page.locator('[data-theme-card]')).toHaveCount(15);
          const marketOrder = await page.locator('[data-theme-card]').evaluateAll(
            cards => cards.map(card => card.getAttribute('data-theme-card')));
          expect(marketOrder.slice(0, featured.length)).toEqual(featured);
          if (hasPreview) {
            for (const id of featured.slice(1)) {
              const live = page.locator(`[data-theme-card="${id}"] a[href^="/theme-preview.html"]`);
              await expect(live).toHaveAttribute('href', '/theme-preview.html?theme=' + id + (prefix ? '&lang=en' : ''));
            }
          }
          if (width === 360) {
            await page.getByRole('textbox', { name: /Filter themes|搜索主题/ }).fill('no-such-theme');
            await page.getByRole('button', { name: /Clear filters|清除筛选/ }).click();
            await expect(page.locator('[data-theme-card]')).toHaveCount(15);
          }
          const opener = page.locator('[data-theme-card="research-folio"] button').first();
          await opener.click();
          const modal = page.getByTestId('theme-preview-modal');
          await expect(modal).toBeInViewport();
          await expect(modal).toHaveJSProperty('open', true);
          await expect(page).toHaveURL(/preview=research-folio/);
          const buttons = modal.locator('button[aria-pressed]');
          await expect(buttons).toHaveCount(4);
          expect(await buttons.evaluateAll(nodes => nodes.every(n => n.scrollWidth <= n.clientWidth + 1))).toBe(true);
          await buttons.nth(2).click();
          await expect(modal.locator('img[alt="research-folio dark"]')).toBeVisible();
          const link = modal.locator('a[href^="/theme-preview.html"]');
          if (hasPreview) {
            await expect(link).toHaveAttribute('href', /theme=research-folio.*mode=dark/);
            if (width === 360 || width === 1440) {
              const url = await link.getAttribute('href');
              await page.goto('https://docs.vanblog.test' + url);
              await expect(page.locator('html')).toHaveAttribute('lang', prefix ? 'en' : 'zh-CN');
              expect(await page.locator('#theme option').evaluateAll(
                options => options.map(option => option.getAttribute('value')))).toEqual(marketOrder);
              const controls = page.locator('#theme, #kind, #mode');
              expect(await controls.evaluateAll(nodes => nodes.every(node => node.clientWidth >= 74))).toBe(true);
              const sample = page.frameLocator('main > iframe');
              await expect(sample.locator('html.dark [data-header="academic"]')).toBeVisible();
              await page.selectOption('#kind', 'reader');
              await expect(sample.locator('.reader-title')).toBeVisible();
              await page.selectOption('#width', '360px');
              await expect(page).toHaveURL(/width=360/);
              await page.reload();
              await expect(page.locator('#width')).toHaveValue('360px');
              await expect(sample.locator('.reader-title')).toBeVisible();
              await page.selectOption('#theme', 'film-arc');
              await page.selectOption('#kind', 'home');
              const film = sample.locator('.motion-journal[data-ready] .film-deck');
              const deck = (await film.boundingBox())!;
              const middle = deck.x + deck.width / 2;
              await page.mouse.move(middle, deck.y + 85);
              await page.mouse.down();
              await page.mouse.move(middle - 92, deck.y + 85, { steps: 8 });
              await page.mouse.up();
              await expect(sample.locator('.motion-journal')).toHaveAttribute('data-index', '1');
              await page.selectOption('#theme', 'vinyl-room');
              await expect(sample.locator('.record-disc')).toBeVisible();
              await sample.locator('[data-step="1"]').click();
              await expect(sample.locator('.motion-journal')).toHaveAttribute('data-index', '1');
              await sample.locator('[data-toggle-motion]').click();
              await expect(sample.locator('[data-toggle-motion]')).toHaveAttribute('aria-pressed', 'true');
              await page.selectOption('#theme', 'photo-journal');
              const stage = sample.locator('.photo-stage[data-ready]');
              await stage.locator('[data-by="1"]').click();
              await expect(stage.locator('output')).toHaveText('02 / 03');
              await stage.locator('.photo-expand').click();
              await expect(stage.locator('dialog')).toBeVisible();
              await page.keyboard.press('Escape');
              await expect(stage.locator('dialog')).toBeHidden();
              await sample.locator('.photo-index summary').first().click();
              await expect(sample.locator('.photo-index details p').first()).toBeVisible();
              await page.click('#compare');
              await expect(page.locator('#gallery button')).toHaveCount(15);
            } else {
              await page.keyboard.press('Escape');
              await expect(modal).toHaveCount(0);
              await expect(opener).toBeFocused();
            }
          }
        } else if (route === '/marketplace/plugins') {
          const cards = page.locator('[data-plugin-card]');
          await expect(cards).toHaveCount(12);
          await cards.first().locator('button').last().click();
          await expect(page.locator('main dialog[open]')).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(page.locator('main dialog[open]')).toHaveCount(0);
          const notifier = page.locator('[data-plugin-card="vanblog-webhook-notifier"]');
          await notifier.getByRole('link').click();
          const heading = page.getByRole('heading', {
            name: prefix ? 'Post and comment alerts' : '新文章和评论通知',
            level: 2,
          });
          await expect(heading).toBeInViewport();
          await expect(page.locator('main article')).toContainText(prefix ? 'Save, enable and test' : '保存、启用并测试');
          if (width === 360) {
            await page.reload();
            await expect(cards).toHaveCount(12);
            await expect(heading).toBeInViewport();
          }
        } else if (route === '/guide/get-started' && width < 1024) {
          await expect(page.locator('main select')).toBeVisible();
          const outline = page.locator('#docs-outline');
          await page.locator('[aria-controls="docs-outline"]').click();
          await expect(outline.locator('.vb-drawer-close')).toBeFocused();
          const second = outline.locator('nav a').nth(1);
          const href = await second.getAttribute('href');
          await second.click();
          await expect(outline).toHaveJSProperty('open', false);
          expect(decodeURIComponent(new URL(page.url()).hash)).toBe(href);
          await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
        } else if (route === '/') {
          const menu = page.locator('[aria-controls="docs-menu"]');
          if (width < 1024) {
            await menu.click();
            const drawer = page.locator('#docs-menu');
            await expect(drawer.locator('.vb-drawer-close')).toBeFocused();
            await expect(drawer.locator('a[aria-current]')).toHaveAttribute('href', prefix + '/');
            await page.keyboard.press('Escape');
            await expect(menu).toBeFocused();
            await menu.click();
            await page.keyboard.press('Control+k');
            await expect(drawer).toHaveJSProperty('open', false);
            await expect(page.getByTestId('docs-search-modal')).toBeVisible();
            await page.keyboard.press('Escape');
          } else {
            await expect(menu).toBeHidden();
          }
          if (width >= 1024) {
            await expect(page.locator('header nav').getByText('VanBlog Agent')).toHaveAttribute('href', prefix + '/features/ai-mcp');
          }
          const art = page.locator('.studio-illustration');
          const canvas = art.locator('canvas');
          const pause = art.locator('.orbit-play');
          const frames = art.locator('nav button');
          const pixels = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
          await pause.click();
          await expect(pause).toHaveAccessibleName(prefix ? 'Play animation' : '播放动画');
          const frozen = await pixels();
          await page.mouse.move(5, 5);
          expect((await pixels()) === frozen).toBeTruthy();
          await frames.nth(1).click();
          await expect(frames.nth(1)).toHaveAttribute('aria-pressed','true');
          expect((await pixels()) !== frozen).toBeTruthy();
          await frames.last().click();
          await expect(frames.last()).toHaveAttribute('aria-pressed','true');
          const preview = await pixels();
          await pause.click();
          await expect.poll(async () => (await pixels()) !== preview).toBeTruthy();
          await expect(page.locator('.writing-demo')).toBeHidden();
          await expect(page.locator('.studio-intro + .studio-section .studio-preview')).toBeVisible();
          await page.locator('a[href="#try-writing"]').click();
          const sheet = page.locator('.writing-sheet');
          await expect(sheet).toBeInViewport();
          const initial = await sheet.locator('.writing-lines mark').textContent();
          const height = (await sheet.boundingBox())!.height;
          await sheet.locator('.writing-toolbar button').first().click();
          const suggestion = await sheet.locator('ins').innerText();
          expect(suggestion.length).toBeLessThan(initial!.length);
          expect((await sheet.boundingBox())!.height).toBeCloseTo(height, 0);
          await sheet.locator('.apply').click();
          await expect(sheet.locator('.writing-lines > p')).toHaveText(suggestion);
          await sheet.locator('.writing-footer button').click();
          await expect(sheet.locator('.writing-lines > p')).toHaveText(initial!);
          await sheet.locator('.writing-toolbar button').last().click();
          await expect(sheet.locator('ins')).not.toHaveText(suggestion);
          await sheet.locator('.writing-footer button').first().click();
          await expect(sheet.locator('.writing-lines > p')).toHaveText(initial!);
          await page.keyboard.press('Escape');
          await expect(sheet).toBeHidden();
          await expect(page).not.toHaveURL(/#try-writing/);
          const viewer = page.locator('.window-scroll');
          const fits = () => viewer.evaluate(async el => {
            await el.querySelector('img')!.decode();
            return el.scrollWidth === el.clientWidth && el.scrollHeight === el.clientHeight;
          });
          await expect.poll(fits).toBe(true);
          if (width === 360 || width === 1440) {
            const weather = art.locator('.orbit-weather');
            await weather.click();
            await expect(weather).toHaveAttribute('data-weather', 'rain');
            await canvas.press('Enter');
            await expect(weather).toHaveAttribute('data-weather', 'snow');
            const night = art.locator('.orbit-time');
            await night.click();
            await expect(page.locator('html')).toHaveClass(/dark/);
            await expect(canvas).toHaveAccessibleName(prefix ? /last bus/ : /末班车/);
            await canvas.press('Enter');
            await expect(art.locator('.wish-star')).toBeAttached();
            const deck = page.locator('.theme-deck');
            const choices = deck.locator('.theme-choices button');
            const shot = deck.locator('.theme-proof img');
            await expect(choices).toHaveCount(featured.length);
            await expect(choices.first()).toHaveAttribute('aria-pressed', 'true');
            await expect(shot).toHaveAttribute('src', /vanblog-v2-dark\.webp/);
            for (const [i, id] of featured.entries()) {
              const choice = choices.nth(i);
              await expect(choice.locator('img')).toHaveAttribute('src', new RegExp(id + '-dark'));
              await choice.click();
              await expect(choice).toHaveAttribute('aria-pressed', 'true');
              await expect(shot).toHaveAttribute('src', new RegExp(id + '-dark'));
              await expect.poll(() => shot.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
              await expect(deck.locator('a[href*="marketplace/themes"]')).toHaveAttribute('href', prefix + '/marketplace/themes?preview=' + id);
              if (hasPreview) {
                const url = '/theme-preview.html?theme=' + id + (prefix ? '&lang=en' : '') + '&mode=dark';
                await expect(deck.locator('figcaption a[target]')).toHaveAttribute('href', url);
                await expect(deck.locator('.theme-stage > a')).toHaveAttribute('href', url);
                if (i === 0) {
                  await expect(deck.locator('iframe')).toHaveCount(0);
                } else {
                  await expect(deck.locator('iframe')).toHaveAttribute('data-loaded', 'true');
                  const embedded = deck.frameLocator('iframe').frameLocator('main > iframe');
                  if (id === 'photo-journal') {
                    await expect(embedded.locator('.photo-stage[data-ready]')).toBeVisible();
                  } else {
                    const scene = embedded.locator('.motion-journal[data-ready]');
                    await expect(scene).toBeVisible();
                    await scene.locator('[data-step="1"]').click();
                    await expect(scene).toHaveAttribute('data-index', '1');
                  }
                }
              }
            }
            await night.click();
            await expect(shot).toHaveAttribute('src', /airmail-light\.webp/);
            const zoom = page.locator('.window-bar button');
            await zoom.click();
            await expect.poll(() => viewer.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
            await zoom.click();
            await expect.poll(fits).toBe(true);
            if (width === 1440) {
              await page.locator('.route-rail button').last().click();
              await expect(page.locator('.last-stop')).toBeInViewport();
            } else {
              await page.locator('.last-stop').scrollIntoViewIfNeeded();
            }
            const cat = page.locator('.station-cat');
            await cat.click();
            await expect(cat).toHaveAttribute('aria-pressed','true');
            await page.locator('.ticket-link').click();
            const download = page.waitForEvent('download');
            await page.locator('.ticket-sheet .primary').click();
            expect((await download).suggestedFilename()).toMatch(/^VanBlog-[A-F0-9]{8}\.png$/);
            await page.keyboard.press('Escape');
            await expect(page.locator('.route-rail button').last()).toHaveAttribute('aria-current','step');
            await expect(page.locator('.last-stop a').last()).toHaveAttribute('href',prefix+'/advanced/migrate');
          }
          const stage = page.locator('.studio-preview img');
          const tabs = page.locator('.studio-switch').first();
          await expect(page.locator('[data-release-bar] a')).toContainText(version);
          await expect(page.locator('[data-release-bar] a')).toHaveAttribute('href', prefix + '/blog/vanblog-2-11-0');
          const schema = await page.locator('script[type="application/ld+json"]').first().textContent();
          expect(JSON.parse(schema!).softwareVersion).toBe(version);
          expect(JSON.parse(schema!).applicationSubCategory).toBe('AI-Native Blog');
          expect(JSON.parse(schema!).description).toContain('VanBlog Agent');
          await expect(page.locator('main h1')).toContainText(prefix ? /AI-native blog/i : 'AI 时代的新博客');
          await expect(page.locator('.studio-intro p')).toContainText('VanBlog Agent');
          await expect(page.locator('.studio-feature').first()).toHaveAttribute('href', prefix + '/features/editor');
          await expect(page.locator('.studio-feature').nth(1)).toContainText('VanBlog Agent');
          expect(JSON.parse(schema!).url).toBe('https://vanblog.mereith.com' + prefix + '/');
          await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', JSON.parse(schema!).description);
          await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /AI-native blog/i);
          await expect(page).toHaveTitle(/AI-native blog/i);
          await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://vanblog.mereith.com' + prefix + '/');
          await expect(stage).toHaveAttribute('src', /agent-split-editor/);
          await tabs.getByRole('button', { name: prefix ? 'Blog' : '博客前台', exact: true }).click();
          await expect(stage).toHaveAttribute('src', /vanblog-v2-(light|dark)\.webp\?v=[^?]+$/);
          await tabs.getByRole('button', { name: prefix ? 'Editor' : '文章编辑', exact: true }).click();
          await expect(stage).toHaveAttribute('src', /admin-editor/);
          await tabs.getByRole('button', { name: prefix ? 'Updates' : '版本更新' }).click();
          await expect(stage).toHaveAttribute('src', /admin-ota-update/);
          await tabs.getByRole('button', { name: prefix ? 'Write with AI' : '边写边问' }).click();
          await expect(stage).toHaveAttribute('src', /agent-split-editor/);
          await page.getByTestId('docs-search-btn').click();
          await expect(page.getByTestId('docs-search-modal')).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(page.getByTestId('docs-search-modal')).toHaveCount(0);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth -
          document.documentElement.clientWidth), route + ' ' + width).toBeLessThanOrEqual(1);
      }
    }
    await page.goto('https://docs.vanblog.test/#themes');
    await expect(page.locator('#themes .theme-choices button').first()).toBeInViewport();
    // Dismiss once across languages. A different release should still be shown.
    await page.goto('https://docs.vanblog.test/');
    const bar = page.locator('[data-release-bar]');
    await expect(bar).toBeVisible();
    expect(await bar.evaluate(el => el.getBoundingClientRect().bottom <= document.querySelector('header')!.getBoundingClientRect().top)).toBe(true);
    await bar.getByRole('button', { name: '关闭更新提示' }).click();
    await expect(bar).toHaveCount(0);
    await page.goto('https://docs.vanblog.test/en/');
    await expect(page.locator('header')).toBeVisible();
    await expect(bar).toHaveCount(0);
    await page.evaluate(() => localStorage.setItem('vanblog.dismissedRelease', 'v0.1.0'));
    await page.reload();
    await expect(bar.getByRole('button', { name: 'Dismiss update' })).toBeVisible();
    if (width === 360) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('https://docs.vanblog.test/#try-writing');
      await expect(page.locator('.writing-sheet')).toBeInViewport();
      await expect(page.locator('.writing-sheet')).toHaveAttribute('data-step', 'review');
      await expect(page.locator('.studio-illustration .orbit-play')).toHaveAccessibleName('播放动画');
    }
    expect(errors).toEqual([]);
  });
}
