import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import path from 'node:path';

const dist = path.resolve(__dirname, '../../../docs/dist');
test('10 - bilingual docs, mobile navigation, search and theme gallery', async ({ page }) => {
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
  for (const width of [360, 820, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const prefix of ['', '/en']) {
      for (const route of ['/', '/guide/get-started', '/marketplace/themes', '/marketplace/plugins']) {
        await page.goto('https://docs.vanblog.test' + prefix + route);
        const content = route === '/guide/get-started' ? page.getByTestId('doc-article-content') : page.locator('main h1').first();
        await expect(content).toBeVisible();
        if (route === '/marketplace/themes') {
          await expect(page.locator('[data-theme-card]')).toHaveCount(12);
          await page.locator('[data-theme-card="research-folio"] button').first().click();
          await expect(page.getByTestId('theme-preview-modal')).toBeInViewport();
        } else if (route === '/guide/get-started' && width < 1024) {
          await expect(page.locator('main select')).toBeVisible();
        } else if (route === '/') {
          await page.getByTestId('docs-search-btn').click();
          await expect(page.getByTestId('docs-search-modal')).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(page.getByTestId('docs-search-modal')).toHaveCount(0);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth -
          document.documentElement.clientWidth), route + ' ' + width).toBeLessThanOrEqual(1);
      }
    }
  }
  expect(errors).toEqual([]);
});
