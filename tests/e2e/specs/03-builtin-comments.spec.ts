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

test('restores a reply on page two, focuses it after posting, and retries the failed sort', async ({ page }) => {
  const root = {
    id: 401, nick: '读者', comment: '<p>第二页留言</p>',
    createdAt: '2026-01-01T00:00:00Z', avatar: '', like: 0,
  };
  const reply = { ...root, id: 402, pid: root.id, rid: root.id, status: 'approved', comment: '<p>草稿回复</p>' };
  let posted = false;
  const sorts: string[] = [];
  await page.route('**/api/comment?path=*', async route => {
    const args = new URL(route.request().url()).searchParams;
    const second = args.get('page') === '2';
    if (args.get('sortBy') === 'like_desc') {
      sorts.push(args.toString());
      if (sorts.length === 1) return route.abort();
    }
    await route.fulfill({ json: {
      count: posted ? 12 : 11, totalPages: 2,
      data: second ? [{ ...root, children: posted ? [reply] : [] }] : [{ ...root, id: 400 }],
    } });
  });
  await page.route('**/api/comment', async route => {
    const body = route.request().postDataJSON();
    posted = body.pid === root.id && body.rid === root.id && body.comment === '草稿回复';
    await route.fulfill({ json: { errno: 0, data: reply } });
  });
  await page.goto('/about');
  const panel = page.locator('#waline');
  const draft = panel.locator('textarea');
  await panel.getByRole('button', { name: '下一页' }).click();
  await panel.locator('[data-comment-id="401"]').getByRole('button', { name: '回复' }).click();
  await draft.fill('草稿回复');
  await page.reload();
  await expect(draft).toHaveValue('草稿回复');
  await expect(panel.locator('.comment-target')).toContainText('读者');
  await expect(panel.locator('.comment-pages')).toContainText('2 / 2');
  await panel.getByLabel('评论昵称').fill('阿林');
  await panel.getByLabel('评论邮箱').fill('reader@example.org');
  await panel.getByRole('button', { name: '提交评论' }).click();
  await expect(panel.locator('[data-comment-id="402"]')).toBeFocused();
  await expect(panel.locator('.comment-pages')).toContainText('2 / 2');
  await expect(draft).toHaveValue('');
  await panel.getByRole('button', { name: '最热' }).click();
  await panel.getByRole('button', { name: '重试' }).click();
  await expect(panel.getByRole('button', { name: '最热' })).toHaveAttribute('aria-pressed', 'true');
  expect(sorts).toHaveLength(2);
  expect(sorts[1]).toEqual(sorts[0]);
  await page.reload();
  await expect(panel.locator('.comment-pages')).toContainText('1 / 2');
  await expect(draft).toHaveValue('');
});

test('blocked or timed out comments keep an editable draft without automatic retries', async ({ page }) => {
  await page.clock.install();
  await page.goto('/post/vanblog-v1-arch');
  const panel = page.locator('#waline');
  const draft = panel.locator('textarea');
  const issue = panel.locator('.comment-submit-issue');
  const submit = panel.getByRole('button', { name: '提交评论' });
  const message = '需要保留的原文';
  await panel.getByLabel('评论昵称').fill('访客');
  await panel.getByLabel('评论邮箱').fill('reader@example.org');
  await draft.fill(message);
  let writes = 0;
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/comment/preview', () => held);
  await page.route('**/api/comment', route => {
    if (++writes === 1) return route.fulfill({ json: { errno: 0, data: { status: 'spam' } } });
    return held;
  });
  try {
    await submit.click();
    await expect(issue).toContainText('未公开');
    await expect(draft).toHaveValue(message);
    await page.reload();
    await expect(draft).toHaveValue(message);
    const preview = page.waitForRequest('**/api/comment/preview');
    await panel.getByRole('button', { name: '预览', exact: true }).click();
    await preview;
    await page.clock.fastForward(11_000);
    await expect(draft).toBeEditable();
    const post = page.waitForRequest('**/api/comment');
    await submit.click();
    await post;
    await page.clock.fastForward(21_000);
    await expect(issue).toContainText('避免重复提交');
    await expect(submit).toBeEnabled();
    await expect(draft).toBeEditable();
    await expect(draft).toHaveValue(message);
    expect(writes).toBe(2);
  } finally {
    release();
  }
});

test('keeps comment controls and replies usable on narrow screens', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  const nick = 'reader'.repeat(10);
  const message = {
    id: 101, nick, comment: '<p>' + 'hello'.repeat(30) + '</p>',
    createdAt: '2025-01-01T00:00:00Z', avatar: '', like: 0,
  };
  await page.route('**/api/comment?**', async (route) => {
    if (!new URL(route.request().url()).searchParams.has('path')) return route.continue();
    await route.fulfill({
      json: { count: 2, totalPages: 1, data: [{
        ...message,
        children: [{
          ...message, id: 102, nick: '作者', isAdmin: true, rid: 101, replyTo: nick,
          comment: '<p><a href="#101">@' + nick + '</a> <img class="wl-emoji" alt="笑" width="56" height="56"></p>',
        }],
      }] },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/post/vanblog-v1-arch');
  const panel = page.locator('#waline');
  const child = panel.locator('[data-comment-id="102"]');
  await expect(child).toBeVisible();
  await expect(child.locator('.comment-byline')).not.toContainText('@' + nick);
  await expect(child.locator('.wl-emoji')).toHaveCSS('display', 'inline-block');
  expect((await child.locator('.wl-emoji').boundingBox())!.height).toBeLessThanOrEqual(28);
  const reactions = panel.locator('.comment-reactions button');
  await expect(reactions).toHaveCount(6);
  expect(await reactions.evaluateAll(nodes => new Set(nodes.map(el => el.offsetTop)).size)).toBe(1);

  await panel.evaluate(el => el.scrollIntoView({ block: 'start' }));
  await expect(panel).toHaveAttribute('data-in-view', '');
  await expect(page.locator('.toc-drawer-fab:visible, [data-back-to-top]:visible')).toHaveCount(0);
  await panel.getByRole('link', { name: '返回顶部' }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(2);

  const draft = panel.locator('textarea');
  await draft.fill('你好');
  await draft.evaluate(el => el.setSelectionRange(1, 1));
  const emoji = panel.getByRole('button', { name: '表情', exact: true });
  await emoji.click();
  await panel.getByRole('button', { name: '😄', exact: true }).click();
  await expect(draft).toHaveValue('你😄好');
  await expect(draft).toBeFocused();
  expect(await draft.evaluate(el => el.selectionStart)).toBe(3);
  await emoji.click();
  await page.keyboard.press('Escape');
  await expect(emoji).toHaveAttribute('aria-expanded', 'false');
  await expect(emoji).toBeFocused();
  await panel.getByRole('button', { name: '预览', exact: true }).click();
  await child.getByRole('button', { name: '回复' }).click();
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('你😄好');
  await expect(panel.getByRole('status')).toContainText('作者');
  await panel.getByRole('button', { name: '取消回复' }).click();
  await expect(draft).toHaveValue('你😄好');

  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    if (width <= 390) {
      const inset = await child.evaluate(el => el.closest('#waline')!.clientWidth -
        el.querySelector('.comment-text')!.clientWidth);
      expect(inset).toBeLessThan(70);
    }
  }
  await page.route('**/api/comment/config', route => route.fulfill({
    json: { data: { wordLimit: 1000, requireEmail: true } },
  }));
  await page.evaluate(() => localStorage.setItem('vanblog_site_locale', 'en'));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.reload();
  const submit = panel.getByRole('button', { name: 'Post Comment' });
  await expect(submit).toBeVisible();
  await expect(panel.getByLabel('Comment email')).toHaveAttribute('aria-required', 'true');
  await expect(draft).toHaveValue('你😄好');
  await expect(panel.locator('.comment-target')).toHaveCount(0);
  await expect(panel.locator('.comment-limit')).toHaveText('4/1000');
  const preview = panel.getByRole('button', { name: 'Preview', exact: true });
  expect((await preview.boundingBox())!.y).toEqual((await submit.boundingBox())!.y);
  await panel.getByRole('button', { name: 'Sign In / Sign Up' }).click();
  await expect(panel.locator('.comment-auth input[type="email"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel.getByRole('button', { name: 'Sign In / Sign Up' })).toBeFocused();
});
