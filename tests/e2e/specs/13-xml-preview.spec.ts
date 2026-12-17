import { expect, test } from '@playwright/test';

test('feed and sitemap URLs keep their XML for machines and show an index on navigation', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const [name, root] of [
    ['feed', 'rss'],
    ['atom', 'feed'],
    ['sitemap', 'urlset'],
  ]) {
    const url = '/' + name + '.xml';
    // Fresh installs generate feeds after initialization.
    await expect.poll(async () => (await request.get(url)).status()).toBe(200);
    const xml = await request.get(url, { headers: { Accept: 'text/html, application/xml' } });
    expect(xml.headers()['content-type']).toContain('xml');
    expect(xml.headers().vary).toContain('Sec-Fetch-Mode');
    const raw = await xml.text();
    const href = '/rss/' + name + '.xsl';
    expect(raw).toContain('href="' + href + '"');
    const sheet = await request.get(href);
    expect(sheet.ok()).toBeTruthy();
    expect(sheet.headers()['content-type']).toContain('xml');

    const preview = await page.goto(url);
    expect(preview.headers()['content-type']).toContain('text/html');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('nav a')).toHaveCount(4);
    if (name !== 'sitemap') {
      await expect(page.locator('code')).toHaveText('http://127.0.0.1:3180' + url);
    } else {
      await expect(page.locator('section a').first()).toHaveAttribute(
        'href',
        'http://127.0.0.1:3180/',
      );
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(await page.evaluate(async (path) => (await fetch(path)).text(), url)).toBe(raw);
    const source = await page.locator('[download]').getAttribute('href');
    const downloaded = await request.get(source, {
      headers: { 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document', Accept: 'text/html' },
    });
    expect(await downloaded.text()).toBe(raw);
    const roots = await page.evaluate(
      ([xml, sheet]) =>
        [xml, sheet].map((text) => {
          const doc = new DOMParser().parseFromString(text, 'application/xml');
          return doc.querySelector('parsererror')?.textContent || doc.documentElement.localName;
        }),
      [raw, await sheet.text()],
    );
    expect(roots).toEqual([root, 'stylesheet']);
  }
  const json = await request.get('/feed.json');
  expect((await json.json()).version).toBe('https://jsonfeed.org/version/1.1');
});
