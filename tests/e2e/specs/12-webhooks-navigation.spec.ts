import { expect, test } from '@playwright/test';
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { getAdminToken } from './auth-helper';

test('save and test both notification destinations, including a rejected 200 response', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  const headers = { token };
  await page.addInitScript((value) => localStorage.setItem('token', value), token);
  const settingsPath = '/api/admin/setting/waline';
  const pluginId = 'vanblog-webhook-notifier';
  const settings = async () => (await (await request.get(settingsPath, { headers })).json()).data;
  const plugins = async () =>
    (await (await request.get('/api/admin/plugin', { headers })).json()).data;
  const saved = await settings();
  const installed = (await plugins()).find((p) => p.pluginId === pluginId);
  test.skip(
    saved?.webhook ||
      saved?.webhookSecretSet ||
      installed.config?.webhookUrl ||
      installed.config?.webhookSecretSet,
    'Requires an isolated instance with no configured endpoints',
  );
  const messages: { url: URL; body: any }[] = [];
  const receiver = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const url = new URL(req.url!, 'http://localhost');
      messages.push({ url, body: JSON.parse(body) });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (messages.length === 1) {
        res.end(JSON.stringify({ errcode: 310000, errmsg: 'keywords not in content' }));
      } else if (messages.length === 3) {
        res.end(JSON.stringify({ code: 19021, msg: 'sign match fail' }));
      } else {
        res.end(JSON.stringify(url.pathname === '/plugin' ? { code: 0 } : { errcode: 0 }));
      }
    });
  });
  await new Promise<void>((resolve) => receiver.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + (receiver.address() as AddressInfo).port;
  try {
    await request.put(settingsPath, {
      headers,
      data: {
        commentAudit: false,
        ipQps: 0,
        forceLoginComment: false,
        'smtp.enabled': false,
      },
    });
    await page.goto('/admin/site/setting?tab=waline');
    const address = page.getByLabel('评论通知 Webhook（可选）', { exact: true });
    const format = page.getByLabel('消息格式', { exact: true });
    await address.fill('https://oapi.dingtalk.com/robot/send?access_token=example');
    await expect(format.locator('option:checked')).toContainText('钉钉');
    await address.fill(base + '/comments');
    await format.selectOption('dingtalk');
    await page.getByLabel('机器人关键词').fill('BlogNews');
    await page.getByLabel('加签密钥（可选）').fill('test-local-key');
    const send = page.getByRole('button', { name: '测试 Webhook', exact: true });
    await expect(send).toBeDisabled();
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await expect(send).toBeEnabled();
    expect((await settings()).webhookSecret).toBeUndefined();
    await send.click();
    await expect(page.getByText(/310000.*关键词/)).toBeVisible();
    await page.reload();
    const key = page.getByLabel('加签密钥（可选）');
    await expect(key).toHaveValue('');
    await key.fill('cancelled-edit');
    await key.clear();
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await expect(send).toBeEnabled();
    expect((await settings()).webhookSecretSet).toBe(true);
    await send.click();
    await expect(page.getByText('Webhook 已接收测试请求')).toBeVisible();
    expect(messages).toHaveLength(2);
    const { url, body } = messages[1];
    expect(body.text.content).toContain('[BlogNews]');
    const timestamp = url.searchParams.get('timestamp');
    expect(url.searchParams.get('sign')).toEqual(
      createHmac('sha256', 'test-local-key')
        .update(timestamp + '\ntest-local-key')
        .digest('base64'),
    );

    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto('/admin/site/plugin');
    const card = page.locator(`[data-toggle-plugin="${pluginId}"]`).locator('../../..');
    await card.getByRole('button', { name: '配置', exact: true }).click();
    const dialog = page.getByRole('dialog');
    const pluginUrl = dialog.getByLabel('Webhook URL', { exact: true });
    await pluginUrl.fill(base + '/plugin');
    await expect(pluginUrl).toHaveAttribute('type', 'password');
    await dialog.getByRole('button', { name: '显示 Webhook URL' }).click();
    await expect(pluginUrl).toHaveAttribute('type', 'text');
    await dialog.getByLabel('消息格式').selectOption('feishu');
    await dialog.getByLabel('加签密钥（可选）').fill('local-plugin-key');
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.getByRole('button', { name: /保存.*测试/ }).click();
    await expect(page.getByText(/19021.*加签/)).toBeVisible();
    await expect(dialog.getByLabel('加签密钥（可选）')).toHaveValue('');
    await dialog.getByRole('button', { name: '保存并测试', exact: true }).click();
    await expect(page.getByText('Webhook 已接收测试请求')).toBeVisible();
    await expect(dialog).not.toBeVisible();
    expect(messages).toHaveLength(4);
    expect(messages[3].body.content.text).toContain('[VanBlog]');
    const signed = messages[3].body;
    expect(signed.sign).toEqual(
      createHmac('sha256', signed.timestamp + '\nlocal-plugin-key').digest('base64'),
    );
    const current = (await plugins()).find((p) => p.pluginId === pluginId);
    expect(current.config.webhookSecret).toBeUndefined();
    expect(current.enabled).toBe(true);

    const reply = await request.post('/api/comment', {
      data: {
        url: '/post/625',
        comment: 'Hello from the visitor',
        nick: 'Reader',
        mail: 'visitor@example.test',
      },
    });
    const comment = (await reply.json()).data;
    try {
      await expect.poll(() => messages.length).toBe(6);
      for (const entry of messages.slice(4)) {
        expect(JSON.stringify(entry.body)).toContain('Hello from the visitor');
        expect(JSON.stringify(entry.body)).not.toContain('visitor@example.test');
      }
    } finally {
      if (comment?.id) await request.delete('/api/admin/comment/' + comment.id, { headers });
    }

    const published = await request.post('/api/admin/article', {
      headers,
      data: {
        title: 'Webhook delivery for a new post',
        category: '技术分享',
        tags: [],
        content: 'Internal article body',
      },
    });
    const article = (await published.json()).data;
    try {
      expect(article?.id).toBeTruthy();
      await expect.poll(() => messages.length).toBe(7);
      expect(messages[6].url.pathname).toBe('/plugin');
      expect(messages[6].body.content.text).toContain('Webhook delivery for a new post');
      expect(messages[6].body.content.text).not.toContain('Internal article body');
    } finally {
      if (article?.id) await request.delete('/api/admin/article/' + article.id, { headers });
    }
  } finally {
    receiver.closeAllConnections();
    receiver.close();
    await request.put(settingsPath, {
      headers,
      data: {
        webhook: '',
        webhookProvider: 'auto',
        webhookKeyword: '',
        webhookSecret: '',
        ...saved,
      },
    });
    await request.put('/api/admin/plugin/' + pluginId, {
      headers,
      data: {
        enabled: installed.enabled,
        config: { webhookSecret: '', ...installed.config },
      },
    });
  }
});

test('manage nested navigation and retain child visibility after hiding and restoring a parent', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  const headers = { token };
  await page.addInitScript((value) => localStorage.setItem('token', value), token);
  const path = '/api/admin/meta/menu';
  const menus = async () => (await (await request.get(path, { headers })).json()).data.data;
  const original = await menus();
  const publicMenus = async () => (await (await request.get('/api/public/meta')).json()).data.menus;
  const row = (name: string) => page.locator(`[data-menu-row="${name}"]`);
  const button = (name: string, action: string) =>
    row(name).getByRole('button', { name: action, exact: true });
  const dialog = page.getByRole('dialog');
  const save = async (name: string, href: string) => {
    await dialog.getByLabel('菜单名称').fill(name);
    await dialog.getByLabel('站内路径或外部链接').fill(href);
    await dialog.getByRole('button', { name: '保存', exact: true }).click();
    await expect(dialog).toBeHidden();
  };
  try {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/admin/site/data');
    const tab = page.getByRole('tab', { name: /导航菜单/ });
    await tab.click();
    await page.getByRole('button', { name: '添加菜单项' }).click();
    await save('Reading', '/tag');
    await button('Reading', '添加子菜单').click();
    await save('One', '/timeline');
    await button('Reading', '添加子菜单').click();
    await save('Two', 'https://example.test/');
    await button('Two', '上移').click();
    await expect(button('One', '上移')).toBeEnabled();
    await expect(button('Two', '上移')).toBeDisabled();
    await button('One', '编辑').click();
    await expect(dialog.getByLabel('菜单名称')).toHaveValue('One');
    await save('First', '/about');
    await button('First', '隐藏').click();
    await expect(row('First')).toContainText('已隐藏');
    await button('Reading', '隐藏').click();
    await expect(row('Two')).toContainText('随上级隐藏');
    expect((await publicMenus()).some((m) => m.name === 'Reading')).toBe(false);
    await page.reload();
    await tab.click();
    await button('Reading', '显示').click();
    await expect(button('Reading', '隐藏')).toBeEnabled();
    expect((await menus()).find((m) => m.name === 'Reading').children.map((m) => m.name)).toEqual([
      'Two',
      'First',
    ]);
    const visible = (await publicMenus()).find((m) => m.name === 'Reading');
    expect(visible.children.map((m) => m.name)).toEqual(['Two']);
    const cms = (await (await request.get('/api/public/cms/export')).json()).data;
    expect(cms.menus.find((m) => m.name === 'Reading')).toEqual(visible);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    const reader = await page.context().newPage();
    try {
      await request.get('/api/revalidate', { params: { path: '/' } });
      await reader.setViewportSize({ width: 1440, height: 900 });
      await reader.goto('/');
      const parent = reader.locator('li.nav-parent').filter({ hasText: 'Reading' }).first();
      await parent.hover();
      await expect(parent.getByText('Two', { exact: true })).toBeVisible();
      await expect(parent.getByText('First', { exact: true })).toHaveCount(0);
      await reader.setViewportSize({ width: 360, height: 800 });
      await reader.locator('[aria-controls="nav-mobile"]').first().click();
      const panel = reader.locator('#nav-mobile');
      await expect(panel.getByText('Two', { exact: true })).toBeVisible();
      await expect(panel.getByText('First', { exact: true })).toHaveCount(0);
    } finally {
      await reader.close();
    }
    page.once('dialog', (prompt) => prompt.accept());
    await button('Two', '删除').click();
    await expect(row('Two')).toHaveCount(0);
    await expect(row('First')).toBeVisible();
  } finally {
    await request.put(path, { headers, data: { data: original } });
  }
});
