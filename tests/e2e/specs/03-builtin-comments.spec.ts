import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

test.describe('03 - Native Built-in Comment System E2E', () => {
  test('posts comment, escapes XSS, deduplicates likes (#257), toggles reactions (#393), and manages in Admin', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);

    // Disable IP QPS rate limit for rapid E2E test actions
    const setting = await request.put('/api/admin/comment/setting', {
      headers: { token },
      data: { ipQps: 0, enableReaction: true },
    });

    expect((await setting.json()).statusCode).toBe(200);
    const saved = await request.get('/api/admin/comment/setting', { headers: { token } });
    expect((await saved.json()).data.ipQps).toBe(0);

    await page.goto('/post/vanblog-v1-arch');
    await expect(page.locator('#waline')).toBeVisible({ timeout: 15000 });

    // Submit a comment containing an XSS probe
    await page.locator('input[aria-label="评论昵称"]').fill('访客小明');
    await page.locator('input[aria-label="评论邮箱"]').fill('xiaoming@example.com');
    await page
      .locator('#vanblog-comment-textarea')
      .fill('太棒了！<script>window.__comment_xss=1</script> 支持 Markdown **加粗**');
    await page.getByRole('button', { name: '预览', exact: true }).click();
    await expect(page.locator('#waline form strong')).toHaveText('加粗');
    await expect(page.locator('#waline form script')).toHaveCount(0);
    await page.getByRole('button', { name: '提交评论' }).click();

    await expect(page.locator('#waline')).toContainText('访客小明', { timeout: 10000 });
    await expect(page.locator('#waline')).toContainText('太棒了！');

    const xss = await page.evaluate(() => Boolean((window as any).__comment_xss));
    expect(xss).toBe(false);

    // Reply from preview must retain the draft and move focus into the editor.
    const draft = page.locator('#vanblog-comment-textarea');
    await draft.fill('**继续写**');
    await page.getByRole('button', { name: '预览', exact: true }).click();
    await page.locator('#waline').getByRole('button', { name: '回复', exact: true }).first().click();
    await expect(draft).toBeFocused();
    await expect(draft).toHaveValue('**继续写**');

    // Toggle Like: click once -> 1, click again -> 0 (deduped, fixes #257)
    const likeBtn = page.locator('button[aria-label="点赞评论"]').first();
    await likeBtn.click();
    await expect(likeBtn).toContainText('1');
    await likeBtn.click();
    await expect(likeBtn).toContainText('0');

    // Toggle Article Emoji Reaction (#393)
    const reactionBtn = page.locator('button[aria-label^="表情反应"]').first();
    await reactionBtn.click();
    await expect(reactionBtn).toContainText('1');

    // Verify Waline-compatible count API
    const countRes = await request.get('/api/comment?type=count&url=/post/vanblog-v1-arch');
    const countJson = await countRes.json();
    expect(countJson.errno).toBe(0);
    expect(countJson.data[0]).toBeGreaterThanOrEqual(1);

    // Open Admin Native Comment Management Page (zero iframe!) and reply as author
    await page.addInitScript((tok) => {
      window.localStorage.setItem('token', tok);
    }, token);
    await page.goto('/admin/site/comment');
    await expect(page.locator('body')).toContainText('访客小明', { timeout: 15000 });
    await expect(page.locator('iframe')).toHaveCount(0);

    // Reply as blog author
    await page.getByRole('button', { name: '回复' }).first().click();
    await page.locator('[role="dialog"] textarea').fill('谢谢支持，这是博主回复！');
    await page.getByRole('button', { name: '发送回复' }).click();
    await expect(page.locator('body')).toContainText('谢谢支持，这是博主回复！', {
      timeout: 10000,
    });

    // Confirm threaded author reply appears on public article with 博主 badge
    await page.goto('/post/vanblog-v1-arch');
    await expect(page.locator('#waline')).toContainText('谢谢支持，这是博主回复！', {
      timeout: 10000,
    });
    await expect(page.locator('#waline')).toContainText('博主');
  });
});

test('previews Waline JSON locally, confirms once and renders imported comments', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  const url = '/post/vanblog-v1-arch';
  const endpoint = '/api/admin/comment/import-waline';
  const payload = {
    type: 'waline',
    version: 1,
    data: {
      Users: [{ objectId: 'writer', display_name: '旧站读者', password: 'must-not-upload' }],
      Comment: [{ url, objectId: 'first', comment: '从旧站带来的 **留言**', user_id: 'writer' }],
    },
  };
  const unauth = await request.post(endpoint, { data: { payload, dryRun: false } });
  expect((await unauth.json()).statusCode).not.toBe(200);
  await page.addInitScript((tok) => localStorage.setItem('token', tok), token);
  await page.goto('/admin/site/comment');
  const requests: string[] = [];
  page.on('request', (req) => {
    if (req.url().endsWith(endpoint)) requests.push(req.postData() || '');
  });
  const file = {
    name: 'waline.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(payload)),
  };
  const input = page.locator('input[type="file"][accept*=".json"]');
  for (const accept of [false, true]) {
    const dialog = page.waitForEvent('dialog');
    const upload = input.setInputFiles(file);
    const preview = await dialog;
    expect(preview.message()).toContain('可导入 1');
    if (accept) await preview.accept();
    else await preview.dismiss();
    await upload;
    await expect(page.getByRole('button', { name: '导入 Waline JSON' })).toBeEnabled();
  }
  expect(requests.map((body) => JSON.parse(body).dryRun)).toEqual([true, true, false]);
  expect(requests.join('')).not.toContain('must-not-upload');
  await page.goto(url);
  await expect(page.locator('#waline')).toContainText('旧站读者');
  await expect(page.locator('#waline strong').filter({ hasText: '留言' })).toBeVisible();
});
