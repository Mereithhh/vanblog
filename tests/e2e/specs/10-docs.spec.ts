import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import path from 'node:path';

const dist = path.resolve(__dirname, '../../../docs/dist');
for (const width of [360, 820, 1024, 1440]) {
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
      return route.fulfill({ path: asset ? file : path.join(dist, 'index.html') });
    });
    await page.setViewportSize({ width, height: 900 });
    for (const prefix of ['', '/en']) {
      for (const route of ['/', '/guide/get-started', '/marketplace/themes', '/marketplace/plugins']) {
        await page.goto('https://docs.vanblog.test' + prefix + route);
        const content = route === '/guide/get-started' ? page.getByTestId('doc-article-content') : page.locator('main h1').first();
        await expect(content).toBeVisible();
        if (route === '/marketplace/themes') {
          await expect(page.locator('[data-theme-card]')).toHaveCount(12);
          await page.locator('[data-theme-card="research-folio"] button').first().click();
          const modal = page.getByTestId('theme-preview-modal');
          await expect(modal).toBeInViewport();
          await expect(page).toHaveURL(/preview=research-folio/);
          const buttons = modal.locator('button[aria-pressed]');
          await expect(buttons).toHaveCount(4);
          expect(await buttons.evaluateAll(nodes => nodes.every(n => n.scrollWidth <= n.clientWidth + 1))).toBe(true);
          await buttons.nth(2).click();
          await expect(modal.locator('img[alt="research-folio dark"]')).toBeVisible();
          const link = modal.locator('a[href^="/theme-preview.html"]');
          if (process.env.CI || existsSync(path.join(dist, 'theme-preview.html'))) {
            await expect(link).toHaveAttribute('href', /theme=research-folio.*mode=dark/);
            if (width === 360 || width === 1440) {
              const url = await link.getAttribute('href');
              await page.goto('https://docs.vanblog.test' + url);
              await expect(page.locator('html')).toHaveAttribute('lang', prefix ? 'en' : 'zh-CN');
              const controls = page.locator('#theme, #kind, #mode');
              expect(await controls.evaluateAll(nodes => nodes.every(node => node.clientWidth >= 74))).toBe(true);
              const sample = page.frameLocator('main > iframe');
              await expect(sample.locator('html.dark [data-header="academic"]')).toBeVisible();
              await page.selectOption('#kind', 'reader');
              await expect(sample.locator('.reader-title')).toBeVisible();
              await page.click('#compare');
              await expect(page.locator('#gallery button')).toHaveCount(12);
            } else {
              await page.keyboard.press('Escape');
              await expect(modal).toHaveCount(0);
            }
          }
        } else if (route === '/marketplace/plugins') {
          const cards = page.locator('[data-plugin-card]');
          await expect(cards).toHaveCount(12);
          await cards.first().locator('button').last().click();
          await expect(page.locator('main dialog[open]')).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(page.locator('main dialog[open]')).toHaveCount(0);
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
          const stage = page.locator('.studio-preview img');
          await expect(stage).toHaveAttribute('src', /vanblog-v2/);
          await page.locator('.studio-switch').first().locator('button').nth(2).click();
          await expect(stage).toHaveAttribute('src', /admin-editor/);
          await page.getByTestId('docs-search-btn').click();
          await expect(page.getByTestId('docs-search-modal')).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(page.getByTestId('docs-search-modal')).toHaveCount(0);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth -
          document.documentElement.clientWidth), route + ' ' + width).toBeLessThanOrEqual(1);
      }
    }
    expect(errors).toEqual([]);
  });
}
