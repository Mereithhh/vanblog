import { test, expect } from '@playwright/test';
import { ADMIN_PASS, ADMIN_USER, encryptPwd, getAdminToken } from './auth-helper';

test.describe('01 - Onboarding, Auth, Security (#615) & Responsive UI', () => {
  test('initializes fresh SQLite VanBlog instance and logs in', async ({ page, request }) => {
    // Initialize via API (deterministic setup) and verify UI login works end-to-end
    const initRes = await request.post('/api/admin/init', {
      data: {
        user: { username: ADMIN_USER, password: encryptPwd(ADMIN_USER, ADMIN_PASS) },
        siteInfo: {
          author: 'E2E Author',
          authorDesc: 'VanBlog Full-Stack Test',
          authorLogo: '/logo.svg',
          siteLogo: '/logo.svg',
          favicon: '/logo.svg',
          siteName: 'VanBlog E2E 测试站',
          siteDesc: 'Built with Drizzle SQLite & Native Comments',
          beianNumber: '',
          beianUrl: '',
          about: { content: '# 关于本站\n\n这是端到端测试站点。' },
          baseUrl: 'http://127.0.0.1:3180',
          enableComment: 'true',
          defaultTheme: 'auto',
          showAdminButton: 'true',
          showRSS: 'true',
          showCopyRight: 'true',
          showDonateButton: 'false',
          showFriends: 'true',
        },
      },
    });
    expect(initRes.ok()).toBeTruthy();

    // Verify fresh installation auto-activates v2.0 flagship theme (vanblog-v2)
    const activeThemeRes = await request.get('/api/public/theme/active');
    const activeTheme = (await activeThemeRes.json()).data;
    expect(activeTheme?.themeId).toBe('vanblog-v2');
    expect(activeTheme?.layout).toMatchObject({ shell: 'studio', header: 'studio', cardColumns: 1, authorSidebar: true });
    expect(activeTheme?.compiledCss).toContain('#f2f5f9');

    // Verify /admin returns strict no-store cache headers (#140) and missing hashed assets return 404 (never HTML)
    const adminHtmlRes = await request.get('/admin/');
    expect(adminHtmlRes.headers()['cache-control']).toContain('no-store');
    const staleAssetRes = await request.get('/admin/assets/nonexistent-old-chunk.js');
    expect(staleAssetRes.status()).toBe(404);

    // Login through real Admin UI (v2.0 Vite + React 19 + Tailwind)
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/admin/user/login');
    await page.locator('input#username, input[placeholder*="用户名"]').first().fill(ADMIN_USER);
    await page.locator('input#password, input[placeholder*="密码"]').first().fill(ADMIN_PASS);
    await page.locator('button[type="submit"]').first().click();

    await page.waitForURL(/\/admin\/(article|welcome)/, { timeout: 20000 });
    await expect(page.locator('body')).toContainText(/文章管理|工作台|概览/);
    expect(pageErrors).toEqual([]);
  });

  test('blocks stored XSS in System Log from crafted X-Real-IP header (#615)', async ({ page, request }) => {
    // Trigger failed login with malicious HTML payload in X-Real-IP and CF-Connecting-IP
    await request.post('/api/admin/auth/login', {
      headers: {
        'X-Real-IP': '<img src=x onerror="window.__vanblog_xss=true">',
        'CF-Connecting-IP': '<script>window.__vanblog_xss=true</script>',
      },
      data: { name: 'attacker', password: 'wrongpassword' },
    });

    // Log in as admin and open System Log tab
    const token = await getAdminToken(request);
    expect(token).toBeTruthy();

    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
    }, token);

    await page.goto('/admin/site/log?tab=system');
    await page.waitForTimeout(1500);

    const xssTriggered = await page.evaluate(() => Boolean((window as any).__vanblog_xss));
    expect(xssTriggered).toBe(false);
  });

  test('verifies desktop & mobile responsive UI and dark mode toggle on public blog', async ({
    page,
    request,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Ensure Next.js ISR cache for "/" reflects initialized siteInfo
    await request.get('/api/revalidate?path=/');

    await page.goto('/');
    await expect(page.locator('body')).toContainText('VanBlog E2E 测试站', { timeout: 15000 });

    // Desktop: no horizontal overflow
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
    );
    expect(desktopOverflow).toBe(false);

    const themeBtn = page.getByRole('button', { name: '切换主题' });
    await expect(themeBtn).toBeVisible();
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveClass(/dark/);
    await themeBtn.click();
    await expect(page.locator('html')).toHaveClass(/light/);
    await themeBtn.click();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveClass(/dark/);
    await themeBtn.click();
    await expect(page.locator('html')).toHaveClass(/light/);

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('body')).toContainText('VanBlog E2E 测试站');
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
    );
    expect(mobileOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });
});
