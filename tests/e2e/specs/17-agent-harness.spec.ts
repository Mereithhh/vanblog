import * as http from 'node:http';
import { expect, test } from '@playwright/test';
import { getAdminToken } from './auth-helper';

function startMockOpenAiServer() {
  let reqCount = 0;
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      reqCount++;
      const bodyStr = Buffer.concat(chunks).toString('utf8');
      let parsed: any = {};
      try {
        parsed = JSON.parse(bodyStr);
      } catch {
        // ignore
      }

      const isCompact =
        Array.isArray(parsed.messages) &&
        parsed.messages[0]?.role === 'system' &&
        String(parsed.messages[0]?.content || '').includes('对话记忆压缩器');

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
      });

      const sendDelta = (delta: Record<string, any>) => {
        res.write(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`);
      };

      if (isCompact) {
        sendDelta({
          content: '### 核心目标\n- 测试 VanBlog Agent 记忆压缩与续聊能力\n### 已确认事实\n- 站点配置与草稿状态正常',
        });
        res.write('data: [DONE]\n\n');
        res.end();
        return;
      }

      // First chunk immediately, then hold 650ms so E2E verifies running indicator stays visible even after text starts!
      sendDelta({ reasoning_content: '正在分析博主的问题并准备回复…' });
      sendDelta({ content: `第 ${reqCount} 次回复：` });
      setTimeout(() => {
        sendDelta({ content: '已完成处理并保存状态。' });
        res.write('data: [DONE]\n\n');
        res.end();
      }, 650);
    });
  });

  return new Promise<{ server: http.Server; baseUrl: string }>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}/v1` });
    });
  });
}

test.describe('17 - VanBlog Agent Harness: Loading, Quick Actions, Persistence & Compact', () => {
  test('shows live running indicator, clickable left-rail quick prompts mid-chat, server persistence, and /compact', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const { server, baseUrl } = await startMockOpenAiServer();

    const prevSettingRes = await request.get('/api/admin/ai/setting', { headers: { token } });
    const prevSetting = (await prevSettingRes.json()).data;

    try {
      const putRes = await request.put('/api/admin/ai/setting', {
        headers: { token },
        data: {
          enabled: true,
          baseUrl,
          apiKey: 'sk-e2e-mock',
          model: 'mock-agent-model',
          temperature: 0.2,
        },
      });
      expect(putRes.ok()).toBeTruthy();

      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/admin/user/login');
      await page.evaluate((tok) => {
        localStorage.setItem('token', tok);
        localStorage.removeItem('vanblog_studio_agent_session_v1');
      }, token);

      await page.goto('/admin/agent');
      await expect(page.getByTestId('agent-fullscreen-workspace')).toBeVisible({ timeout: 15000 });

      // 1. Send first message and assert running indicator stays visible even while partial text is streaming!
      const input = page.getByTestId('agent-input');
      await input.fill('第一条测试消息：帮我看看站点状态');
      await page.getByTestId('agent-send-btn').click();

      await expect(page.getByTestId('agent-running-indicator')).toBeVisible({ timeout: 5000 });
      await expect(page.locator('body')).toContainText('已完成处理并保存状态。', { timeout: 10000 });
      await expect(page.getByTestId('agent-running-indicator')).toBeHidden({ timeout: 5000 });

      // 2. Mid-conversation (turns > 0): click another skill in the left rail and verify its quick prompt is visible & clickable!
      await page.getByRole('button', { name: /访问量与设置|Traffic and settings/ }).click();
      const firstQuickPrompt = page.getByTestId('agent-skill-quick-prompt').first();
      await expect(firstQuickPrompt).toBeVisible();
      await firstQuickPrompt.click();
      await expect(page.locator('body')).toContainText('第 2 次回复：已完成处理并保存状态。', {
        timeout: 10000,
      });

      // 3. Send a 3rd turn so we have 6 messages, then test manual compact!
      await input.fill('第三条消息：继续检查草稿箱');
      await page.getByTestId('agent-send-btn').click();
      await expect(page.locator('body')).toContainText('第 3 次回复：已完成处理并保存状态。', {
        timeout: 10000,
      });

      const compactBtn = page.getByTestId('agent-compact-btn');
      await expect(compactBtn).toBeVisible();
      await compactBtn.click();

      const compactCard = page.getByTestId('agent-compact-memory-card');
      await expect(compactCard).toBeVisible({ timeout: 10000 });
      await compactCard.getByRole('button').first().click();
      await expect(compactCard).toContainText('测试 VanBlog Agent 记忆压缩与续聊能力');

      // 4. Reload page, clear localStorage cache, and verify session + compact summary reload cleanly from server!
      await page.evaluate(() => {
        localStorage.removeItem('vanblog_studio_agent_session_v1');
      });
      await page.reload();
      await expect(page.getByTestId('agent-fullscreen-workspace')).toBeVisible({ timeout: 15000 });

      await page.getByRole('button', { name: /历史对话|History/ }).click();
      const sessionList = page.getByTestId('agent-session-list');
      await expect(sessionList).toContainText('第一条测试消息', { timeout: 10000 });

      await sessionList.getByRole('button', { name: /第一条测试消息/ }).click();
      await expect(page.locator('body')).toContainText('第 3 次回复：已完成处理并保存状态。', {
        timeout: 10000,
      });
      await expect(page.getByTestId('agent-compact-memory-card')).toBeVisible();

      // 5. Verify zero horizontal overflow at desktop (1440) and mobile (390) + slash command /new via prefix Enter
      const overflow1440 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow1440).toBeLessThanOrEqual(1);

      await input.fill('/ne');
      await input.press('Enter');
      await expect(page.getByTestId('agent-compact-memory-card')).toBeHidden({ timeout: 5000 });

      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(150);
      const overflow390 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow390).toBeLessThanOrEqual(1);
    } finally {
      await request.put('/api/admin/ai/setting', {
        headers: { token },
        data: { ...prevSetting, enabled: Boolean(prevSetting?.enabled) },
      });
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
