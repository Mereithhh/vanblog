import { test, expect } from '@playwright/test';
import { getAdminToken } from './auth-helper';

test('AI presets, local text probe, DNS failure, language and narrow screens', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  await page.addInitScript((tok) => localStorage.setItem('token', tok), token);
  await page.route('**/api/admin/ai/models', (route) =>
    route.fulfill({ json: { statusCode: 200, data: { models: ['first-model', 'second-model'] } } }),
  );
  await page.goto('/admin/site/setting?tab=ai');
  const card = page.getByTestId('ai-connection');
  const base = card.locator('#ai-base');
  const model = card.locator('#ai-model');
  const key = card.locator('#ai-key');
  const probe = card.getByRole('button', { name: '测试连接' });
  const preset = (id: string) => page.getByTestId('ai-preset-' + id);
  await expect(preset('flash')).toBeEnabled();
  await preset('flash').click();
  await expect(model).toHaveValue('deepseek-flash');
  await expect(base).toHaveValue('https://api.deepseek.com');
  await key.fill('fake-local-key');
  await preset('pro').click();
  await expect(key).toHaveValue('fake-local-key');
  await preset('glm').click();
  await expect(key).toHaveValue('');
  await expect(model).toHaveValue('glm-4.7-flash');
  await expect(card).toContainText('并发量');
  await preset('free').click();
  await expect(model).toHaveValue('openrouter/free');
  await expect(card.getByRole('link')).toHaveAttribute(
    'href',
    'https://openrouter.ai/settings/keys',
  );
  await key.fill('fake-router-key');
  await preset('aiapi-network').click();
  await expect(key).toHaveValue('');
  await expect(base).toHaveValue('https://api.aiapi.network/v1');
  await expect(model).toHaveValue('gpt-6.1-terra');
  await expect(card.getByRole('link')).toHaveAttribute('href', 'https://aiapi.network/keys');
  await preset('local').click();
  await expect(key).toHaveValue('ollama');
  await base.fill('http://127.0.0.1:3189/v1');
  await key.fill('mock-key');
  await probe.click();
  await expect(card.getByRole('status')).toContainText('已收到文字回复');
  await base.fill('deeepseek');
  await probe.click();
  await expect(card.getByRole('alert')).toContainText('https://api.deepseek.com');
  await page.route('**/api/admin/ai/test', (route) =>
    route.fulfill({
      json: { statusCode: 200, data: { ok: false, reason: 'dns', host: 'api.deepseek.com' } },
    }),
  );
  await preset('flash').click();
  await key.fill('mock-key');
  await probe.click();
  await expect(card.getByRole('alert')).toContainText('api.deepseek.com');
  await expect(card.getByRole('alert')).toContainText('DNS');
  await preset('glm').click();
  await expect(card.getByRole('alert')).toHaveCount(0);
  for (const [locale, title, width] of [
    ['zh-CN', '连接 AI 服务', 320],
    ['zh-TW', '連接 AI 服務', 390],
    ['en', 'Connect an AI service', 1024],
  ] as const) {
    await page.setViewportSize({ width, height: 850 });
    await page.evaluate((lang) => localStorage.setItem('vanblog_admin_locale', lang), locale);
    await page.reload();
    await expect(card.getByRole('heading')).toHaveText(title);
    await preset('local').click();
    expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
  }
});

test('save two connections, choose a discovered model per task, then remove it', async ({
  page,
  request,
}) => {
  const token = await getAdminToken(request);
  await page.addInitScript((tok) => localStorage.setItem('token', tok), token);
  await page.route('**/api/admin/ai/models', (route) =>
    route.fulfill({ json: { statusCode: 200, data: { models: ['fast-local', 'writer-local'] } } }),
  );
  await page.goto('/admin/site/setting?tab=ai');
  const card = page.getByTestId('ai-connection');
  const profiles = card.locator('#ai-profiles');
  await card.getByRole('button', { name: '添加模型' }).click();
  const partialSave = page.waitForResponse(
    (r) => r.url().endsWith('/ai/setting') && r.request().method() === 'PUT',
  );
  await page.getByRole('button', { name: '保存 Skills', exact: true }).click();
  const partial = await partialSave;
  expect(Object.keys(partial.request().postDataJSON())).toEqual(['customSkills']);
  expect((await partial.json()).data.profiles).toEqual([]);
  await expect(profiles).not.toHaveValue('');
  await card.locator('#ai-base').fill('http://127.0.0.1:3189/v1');
  await card.locator('#ai-key').fill('local-fixture');
  await card.locator('#ai-key').blur();
  await card.locator('#ai-model-search').fill('writer');
  await expect(card.getByText('fast-local')).toHaveCount(0);
  await card.getByRole('button', { name: 'writer-local' }).click();
  await card.locator('#route-agent').selectOption({ index: 1 });
  const save = card.getByRole('button', { name: '保存', exact: true });
  await save.click();
  await expect(card.getByRole('status')).toContainText('已保存');
  await page.reload();
  await expect(card.locator('#route-agent')).not.toHaveValue('');
  await profiles.selectOption({ index: 1 });
  await expect(card.locator('#ai-model')).toHaveValue('writer-local');
  await expect(card.locator('#ai-key')).toHaveValue('********');
  await card.getByRole('button', { name: '移除' }).click();
  await save.click();
  await expect(card.getByRole('status')).toContainText('已保存');
  await page.reload();
  await expect(profiles).toBeEnabled();
  await expect(profiles.locator('option')).toHaveCount(1);
});
