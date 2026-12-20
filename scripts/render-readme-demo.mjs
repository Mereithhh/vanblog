// Run after pnpm docs:build. Uses the homepage components, Chromium and FFmpeg.
import { chromium } from '@playwright/test';
import { existsSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { tmpdir } from 'node:os';

const browser = await chromium.launch();
const tmp = mkdtempSync(path.join(tmpdir(), 'vanblog-frames-'));
try {
  for (const scheme of ['light', 'dark']) {
    if (process.argv.includes('--dark-only') && scheme !== 'dark') continue;
    for (const lang of ['zh', 'en']) {
      const page = await browser.newPage({
        viewport: { width: 1040, height: 460 },
        colorScheme: scheme,
      });
      await page.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.host !== 'preview.test') return route.abort();
        const file = path.join('docs/dist', u.pathname);
        return route.fulfill({
          path: path.extname(file) && existsSync(file) ? file : 'docs/dist/index.html',
        });
      });
      await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
      await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
      await page.goto('https://preview.test/' + (lang === 'zh' ? '' : 'en/'));
      await page.locator('.writing-demo').evaluate((dialog) => dialog.show());
      await page.locator('.writing-sheet').waitFor();
      // Compose the two live examples in one small frame for the GitHub column.
      await page.addStyleTag({
        content:
          'html{scrollbar-gutter:auto}body{background:#edf3ff;overflow:hidden} .studio-illustration,.writing-demo{position:fixed!important;z-index:9999;box-sizing:border-box}' +
          '.studio-illustration{left:20px;top:20px;width:392px;height:420px;background:#0d1a41;border-radius:18px;overflow:hidden}' +
          '.studio-illustration nav,.studio-illustration button,.studio-illustration::after{display:none!important}' +
          '.studio-illustration canvas{border-bottom:3px solid #ffbd69}' +
          '.writing-panel{padding:0}.writing-demo{margin:0;width:auto;background:transparent;inset:20px 20px 20px 432px;padding:0!important;border:0!important} .writing-stage{padding:0;display:block;background:none;border:0}' +
          '.writing-demo .studio-heading{display:none} .writing-sheet{display:flex;flex-direction:column;height:420px;box-shadow:none}' +
          '.writing-body{padding:24px 35px;flex:1} .writing-body h3{font-size:26px} .writing-lines{line-height:1.48}' +
          '.writing-body>p{margin-bottom:12px} .writing-diff{margin:0 -12px} .writing-sheet *{animation:none!important;transition:none!important}' +
          '.readme-title{position:absolute;bottom:52px;left:26px;color:white;z-index:2;font-size:35px;letter-spacing:-1px;font-weight:700} .readme-title small{display:block;font-size:17px;letter-spacing:0;margin-top:3px;color:#ccdcff;font-weight:500}' +
          'body:before{content:"";position:fixed;inset:0;z-index:9998;background:#eef3fc}',
      });
      if (scheme === 'dark')
        await page.addStyleTag({
          content:
            'body:before{background:#080f24}.studio-illustration canvas{border-color:#56f4d9}',
        });
      await page.evaluate((lang) => {
        const label = document.createElement('div');
        label.className = 'readme-title';
        label.textContent = 'VanBlog';
        const caption = document.createElement('small');
        caption.textContent = lang === 'zh' ? 'AI 写作演示' : 'AI writing demo';
        label.append(caption);
        document.querySelector('.studio-illustration').append(label);
        document.querySelector('.writing-toolbar button').focus();
      }, lang);
      await page.evaluate(() => document.activeElement.blur());
      // A local cursor points at each action just before the click.
      await page.evaluate(() => {
        const cursor = document.createElement('div');
        cursor.id = 'demo-cursor';
        cursor.style.cssText =
          'position:fixed;z-index:10001;pointer-events:none;filter:drop-shadow(0 2px 3px #00193450)';
        cursor.innerHTML =
          '<svg width="25" height="28" viewBox="0 0 25 28"><path d="M2 2L21 14L13 15L18 24L13 26L9 17L3 23Z" stroke="white" stroke-width="2" stroke-linejoin="round" fill="#172335"/></svg>';
        document.body.append(cursor);
      });
      const pattern = path.join(tmp, '%d.png');
      for (let i = 0; i < 80; i++) {
        if (i === 20)
          await page
            .locator('.writing-toolbar button')
            .first()
            .evaluate((el) => el.click());
        if (i === 41) await page.locator('.writing-footer .apply').evaluate((el) => el.click());
        if (i === 72) await page.locator('.writing-footer button').evaluate((el) => el.click());
        await page.clock.runFor(150);
        await page.evaluate((i) => {
          const cursor = document.getElementById('demo-cursor');
          const [start, selector] =
            i < 28
              ? [14, '.writing-toolbar button']
              : i < 60
                ? [35, '.writing-footer button:last-child']
                : [66, '.writing-footer button:last-child'];
          const box = document.querySelector(selector).getBoundingClientRect();
          cursor.style.left = box.right - 18 + Math.max(0, start + 4 - i) * 5 + 'px';
          cursor.style.top = box.bottom - 9 + Math.max(0, start + 4 - i) * 6 + 'px';
          cursor.style.opacity = i >= start && i < start + 8 ? '1' : '0';
          cursor.style.transform = i === start + 6 ? 'scale(.78)' : '';
        }, i);
        await page.screenshot({ path: path.join(tmp, i + '.png') });
      }
      const result = spawnSync(
        'ffmpeg',
        [
          '-loglevel',
          'error',
          '-y',
          '-framerate',
          '10',
          '-i',
          pattern,
          '-filter_complex_threads',
          '1',
          '-filter_complex',
          'scale=936:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=184[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
          '-loop',
          '0',
          '-f',
          'gif',
          'pipe:1',
        ],
        { maxBuffer: 16 * 1024 * 1024, timeout: 30000 },
      );
      if (result.status !== 0) throw Error(String(result.stderr));
      writeFileSync(
        'img/writing-' + lang + (scheme === 'dark' ? '-dark' : '') + '.gif',
        result.stdout,
      );
      await page.close();
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
  await browser.close();
}
