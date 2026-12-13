import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

test.describe('08 - Theme Engine v2 Structural Shells, Package Import/Export & Headless CMS', () => {
  test('renders distinct structural shells (fluid, next-rail, cactus, bento, studio) & imports/exports .vbtheme.json', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    // Verify fluid-glass activates fluid shell (Hero Banner + Alternating Cards)
    await request.post('/api/admin/theme/fluid-glass/activate', { headers: { token } });
    await request.get('/api/revalidate?path=/');
    await page.goto('/');
    await expect(page.locator('[data-theme-shell="fluid"]')).toBeVisible({ timeout: 15000 });

    // Verify next-scholar activates next-rail shell (Fixed Left Rail + Stream)
    await request.post('/api/admin/theme/next-scholar/activate', { headers: { token } });
    await request.get('/api/revalidate?path=/');
    await page.goto('/');
    await expect(page.locator('[data-theme-shell="next-rail"]')).toBeVisible({ timeout: 15000 });

    // Verify terminal-cyber activates cactus shell (Zero-Sidebar Monospace Archive)
    await request.post('/api/admin/theme/terminal-cyber/activate', { headers: { token } });
    await request.get('/api/revalidate?path=/');
    await page.goto('/');
    await expect(page.locator('[data-theme-shell="cactus"]')).toBeVisible({ timeout: 15000 });

    // Verify atelier-bento activates bento shell (12-Col Bento Dashboard + 3-Col Wall)
    await request.post('/api/admin/theme/atelier-bento/activate', { headers: { token } });
    await request.get('/api/revalidate?path=/');
    await page.goto('/');
    await expect(page.locator('[data-theme-shell="bento"]')).toBeVisible({ timeout: 15000 });

    // Import custom .vbtheme.json theme package & export it back
    const importRes = await request.post('/api/admin/theme/import', {
      headers: { token },
      data: {
        overwrite: true,
        package: {
          schemaVersion: 2,
          kind: 'vanblog-theme-package',
          themeId: 'e2e-hexo-port',
          name: 'E2E Hexo Port',
          version: '1.0.0',
          author: 'Mereith',
          description: 'Ported theme test',
          manifest: {
            category: 'modern',
            layout: { shell: 'studio', cardColumns: 2 },
            i18n: {
              'zh-CN': { name: 'E2E 移植主题', description: '测试移植主题' },
              en: { name: 'E2E Hexo Port', description: 'Ported theme test' },
            },
          },
          customCss: 'body:not(.dark) { background: #f8f8f6; }',
        },
      },
    });
    expect(importRes.ok()).toBeTruthy();

    const exportRes = await request.get('/api/admin/theme/e2e-hexo-port/export', {
      headers: { token },
    });
    expect(exportRes.ok()).toBeTruthy();
    const exported = (await exportRes.json()).data;
    expect(exported.kind).toBe('vanblog-theme-package');
    expect(exported.manifest?.layout?.shell).toBe('studio');

    // Restore vanblog-v2 flagship theme
    await request.post('/api/admin/theme/vanblog-v2/activate', { headers: { token } });
    await request.get('/api/revalidate?path=/');
    await page.goto('/');
    await expect(page.locator('[data-theme-shell="studio"]')).toBeVisible({ timeout: 15000 });
  });

  test('verifies Headless CMS Public API (CORS, private isolation) and CMS-only mode landing page', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    // Verify /api/public/cms/manifest & /api/public/cms/export with CORS & private post exclusion
    const manRes = await request.get('/api/public/cms/manifest');
    expect(manRes.status()).toBe(200);
    expect(manRes.headers()['access-control-allow-origin']).toBe('*');
    const man = (await manRes.json()).data;
    expect(man.cmsVersion).toBe('2.1.0');
    expect(man.totalArticles).toBeGreaterThanOrEqual(1);

    const expRes = await request.get('/api/public/cms/export');
    expect(expRes.status()).toBe(200);
    const exp = (await expRes.json()).data;
    expect(Array.isArray(exp.articles)).toBe(true);
    expect(exp.articles.some((a: any) => a.title === '机密文章')).toBe(false);

    // Toggle Headless CMS mode on via Admin API, verify "/" renders Headless CMS landing screen, then disable
    await request.put('/api/admin/cms/setting', {
      headers: { token },
      data: {
        headlessCmsMode: true,
        externalFrontendUrl: 'https://hexo.example.com',
        corsOrigins: '*',
      },
    });
    await request.get('/api/revalidate?path=/');
    await page.goto('/');
    await expect(page.locator('[data-testid="headless-cms-landing"]')).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator('a[href="https://hexo.example.com"]')).toBeVisible();

    // Restore standard blog mode
    await request.put('/api/admin/cms/setting', {
      headers: { token },
      data: { headlessCmsMode: false },
    });
    await request.get('/api/revalidate?path=/');
  });
});
