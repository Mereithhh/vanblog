import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

test.describe('05 - Full i18n, 12 Themes, 12 Plugins & Marketplaces', () => {
  test('switches public storefront between zh-CN and en without hydration errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

    // Click locale switcher once: zh-CN -> en
    const switcher = page.locator('[data-vanblog-locale-switcher]').first();
    await expect(switcher).toBeVisible({ timeout: 10000 });
    await switcher.click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('body')).toContainText('Home');
    await expect(page.locator('#nav button[aria-label="Switch theme"]')).toBeVisible();
    const search = page.locator('#nav button[aria-label="Search"]');
    await search.click();
    await expect(page.getByRole('searchbox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(search).toBeFocused();
    await expect(page.locator('body')).toContainText(/posts/i);
    await expect(page.locator('body')).toContainText('Categories');

    // Verify reading progress plugin is injected live on the storefront
    await expect(page.locator('#vanblog-reading-progress-bar')).toBeAttached({ timeout: 10000 });

    // Visit an article and verify English comment UI + live reading-time badge
    await page.goto('/post/mcp-agent-post');
    await expect(page.locator('body')).toContainText('Post Comment', { timeout: 15000 });
    await expect(page.locator('#vanblog-reading-time-badge')).toContainText('min read', {
      timeout: 10000,
    });

    // Reset visitor locale back to zh-CN
    await page.evaluate(() => window.localStorage.setItem('vanblog_site_locale', 'zh-CN'));
    expect(pageErrors).toEqual([]);
  });

  test('verifies 12 i18n themes, 12 i18n plugins, and Admin EN language switching', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    // Verify API catalogs
    const themesRes = await request.get('/api/admin/theme', { headers: { token } });
    const themes = (await themesRes.json()).data || [];
    expect(themes.filter((t: any) => t.builtin)).toHaveLength(12);
    for (const theme of themes.filter((t: any) => t.builtin)) {
      expect(theme.author).toBe('Mereith');
      expect(theme.manifest?.i18n?.en?.name).toBeTruthy();
    }

    const pluginsRes = await request.get('/api/admin/plugin', { headers: { token } });
    const plugins = (await pluginsRes.json()).data || [];
    expect(plugins.length).toBeGreaterThanOrEqual(12);
    for (const plugin of plugins.filter((p: any) => p.builtin)) {
      expect(plugin.author).toBe('Mereith');
      expect(plugin.manifest?.i18n?.en?.name).toBeTruthy();
    }

    // Open Admin in English locale
    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
      window.localStorage.setItem('vanblog_admin_locale', 'en');
    }, token);

    await page.goto('/admin/site/theme');
    await expect(page.locator('body')).toContainText('Theme Marketplace', { timeout: 15000 });
    await expect(page.locator('body')).toContainText('Swiss Brutalist');
    await expect(page.locator('body')).toContainText('Atelier Bento');
    await expect(page.locator('body')).toContainText('NexT Scholar');

    await page.goto('/admin/site/plugin');
    await expect(page.locator('body')).toContainText('Plugin Marketplace', { timeout: 15000 });
    await expect(page.locator('body')).toContainText('Reading progress');
    await expect(page.locator('body')).toContainText('Enlarge images');
    await expect(page.locator('body')).toContainText('Site announcement');

    await expect(page.locator('.admin-sidebar nav a[aria-current]')).toHaveAttribute('href', /site\/plugin$/);
    await page.setViewportSize({ width: 360, height: 610 });
    const trigger = page.locator('[aria-controls="admin-menu"]');
    await trigger.click();
    const drawer = page.locator('#admin-menu');
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('button').first()).toBeFocused();
    await expect(drawer.locator('nav a[aria-current]')).toBeInViewport();
    await drawer.locator('nav').evaluate(node => { node.scrollTop = node.scrollHeight; });
    await expect(drawer.locator('button').first()).toBeInViewport();
    await expect(drawer.locator('.admin-nav-footer')).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await drawer.locator('nav a[href$="/site/theme"]').click();
    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL(/site\/theme$/);

    // Reset admin locale back to default zh-CN
    await page.evaluate(() => window.localStorage.setItem('vanblog_admin_locale', 'zh-CN'));
  });
});
