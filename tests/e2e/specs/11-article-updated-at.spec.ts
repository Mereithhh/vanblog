import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { ADMIN_PASS, ADMIN_USER, encryptPwd, getAdminToken } from './auth-helper';

async function ensureAdminToken(request: APIRequestContext) {
  const probe = await request.post('/api/admin/auth/login', {
    data: { username: ADMIN_USER, password: encryptPwd(ADMIN_USER, ADMIN_PASS) },
  });
  const json = await probe.json();
  if (json?.data?.token) {
    return json.data.token as string;
  }
  if (json?.statusCode !== 233) {
    throw new Error(`Admin login failed: ${JSON.stringify(json)}`);
  }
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
  return getAdminToken(request);
}

const DAY = 86400000;
function isoDaysAgo(days: number) {
  return new Date(Date.now() - days * DAY - 3600_000).toISOString();
}
const CREATED = isoDaysAgo(2000);
const UPDATED_RECENT = isoDaysAgo(2);
const UPDATED_STALE = isoDaysAgo(40);

const shells = [
  { themeId: 'default', shell: 'classic' },
  { themeId: 'vanblog-v2', shell: 'studio' },
  { themeId: 'editorial-serif', shell: 'next-rail' },
  { themeId: 'terminal-cyber', shell: 'cactus' },
  { themeId: 'fluid-glass', shell: 'fluid' },
  { themeId: 'swiss-brutalist', shell: 'bento' },
  { themeId: 'research-folio', shell: 'academic' },
];

function siteDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  }).format(new Date(iso));
}

async function createArticle(
  request: APIRequestContext,
  token: string,
  data: Record<string, unknown>,
) {
  const res = await request.post('/api/admin/article', { headers: { token }, data });
  const json = await res.json();
  expect(json.statusCode, JSON.stringify(json)).toBe(200);
  expect(json.data?.id).toBeTruthy();
}

async function activate(request: APIRequestContext, token: string, id: string, paths: string[]) {
  const res = await request.post('/api/admin/theme/' + id + '/activate', { headers: { token } });
  expect(res.ok()).toBeTruthy();
  for (const route of paths) {
    const refresh = await request.get('/api/revalidate', { params: { path: route } });
    expect(refresh.ok(), 'Revalidate ' + route).toBeTruthy();
  }
}

async function expectUpdated(page: Page, pathname: string, day: string) {
  await page.goto('/post/' + pathname);
  const updated = page.locator('[data-article-updated]');
  await expect(updated).toBeVisible();
  await expect(updated).toContainText(day);
  await expect(page.locator('[data-article-published]')).toContainText(siteDay(CREATED));
}

test.describe('11 - article updated time and outdated alert', () => {
  test.beforeAll(async ({ request }) => {
    const token = await ensureAdminToken(request);
    await request.post('/api/admin/category', {
      headers: { token },
      data: { name: '技术分享' },
    });
    await createArticle(request, token, {
      title: '刚改过的旧文章',
      category: '技术分享',
      pathname: 'edited-recent',
      content: '这篇旧文刚刚改过，不应再提示过时。',
      createdAt: CREATED,
      updatedAt: UPDATED_RECENT,
    });
    await createArticle(request, token, {
      title: '改过但仍然过时的文章',
      category: '技术分享',
      pathname: 'edited-stale',
      content: '这篇在几个月前改过，仍应提示过时。',
      createdAt: CREATED,
      updatedAt: UPDATED_STALE,
    });
    await createArticle(request, token, {
      title: '从未再改的旧文章',
      category: '技术分享',
      pathname: 'untouched-old',
      content: '发布后再也没有改过。',
      createdAt: CREATED,
      updatedAt: CREATED,
    });
    const now = new Date().toISOString();
    await createArticle(request, token, {
      title: '刚刚发布的文章',
      category: '技术分享',
      pathname: 'fresh-post',
      content: '发布时间就是更新时间。',
      createdAt: now,
      updatedAt: now,
    });
  });

  test.afterAll(async ({ request }) => {
    const token = await ensureAdminToken(request);
    await activate(request, token, 'vanblog-v2', ['/']);
  });

  test('alert follows updatedAt and edited posts show 更新于', async ({ page, request }) => {
    test.setTimeout(180000);
    const token = await ensureAdminToken(request);
    const paths = ['/post/edited-recent', '/post/edited-stale', '/post/untouched-old', '/post/fresh-post'];

    for (const { themeId } of shells) {
      await activate(request, token, themeId, paths);
      await page.goto('/post/edited-recent');
      await expect(page.locator('main[data-vanblog-theme]')).toHaveAttribute('data-vanblog-theme', themeId);
      await expectUpdated(page, 'edited-recent', siteDay(UPDATED_RECENT));
      await expect(page.locator('[data-article-outdated]')).toHaveCount(0);

      await expectUpdated(page, 'edited-stale', siteDay(UPDATED_STALE));
      const stale = page.locator('[data-article-outdated]');
      await expect(stale).toBeVisible();
      const staleText = await stale.innerText();
      const staleMatch = staleText.match(/编写于 (\d+) 天前，最后修改于 (\d+) 天前/);
      expect(staleMatch, staleText).toBeTruthy();
      const createdDays = Number(staleMatch![1]);
      const updatedDays = Number(staleMatch![2]);
      expect(createdDays).toBeGreaterThan(1000);
      expect(updatedDays).toBeGreaterThan(30);
      expect(updatedDays).toBeLessThan(createdDays);

      await page.goto('/post/untouched-old');
      await expect(page.locator('[data-article-updated]')).toHaveCount(0);
      const untouched = await page.locator('[data-article-outdated]').innerText();
      const untouchedMatch = untouched.match(/编写于 (\d+) 天前，最后修改于 (\d+) 天前/);
      expect(untouchedMatch, untouched).toBeTruthy();
      expect(untouchedMatch![1]).toBe(untouchedMatch![2]);
      expect(Number(untouchedMatch![1])).toBeGreaterThan(1000);

      await page.goto('/post/fresh-post');
      await expect(page.locator('[data-article-updated]')).toHaveCount(0);
      await expect(page.locator('[data-article-outdated]')).toHaveCount(0);
    }

    await page.evaluate(() => localStorage.setItem('vanblog_site_locale', 'en'));
    await page.goto('/post/edited-recent');
    await expect(page.locator('[data-article-updated]')).toContainText('Updated');
    await expect(page.locator('[data-article-updated]')).toContainText(siteDay(UPDATED_RECENT));
    await page.goto('/post/edited-stale');
    await expect(page.locator('[data-article-outdated]')).toContainText('last updated');

    await page.evaluate(() => localStorage.setItem('vanblog_site_locale', 'zh-TW'));
    await page.goto('/post/edited-recent');
    await expect(page.locator('[data-article-updated]')).toContainText('更新於');
    await page.evaluate(() => localStorage.removeItem('vanblog_site_locale'));
  });
});
