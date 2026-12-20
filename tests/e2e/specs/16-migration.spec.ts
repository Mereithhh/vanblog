import { test, expect, type Page } from '@playwright/test';
import { getAdminToken } from './auth-helper';
const file = (page: Page, name: string, data: string) =>
  page
    .getByTestId('migration-file')
    .setInputFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(data) });
const button = (page: Page) =>
  page.getByRole('button', { name: /保存为新草稿|Save as new drafts/ });
test.beforeEach(async ({ page, request }) => {
  await page.addInitScript((t) => localStorage.setItem('token', t), await getAdminToken(request));
  await page.goto('/admin/article?migrate=1');
});
test('migration previews WXR locally, saves only approved posts and checks existing drafts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  const writes: string[] = [];
  page.on('request', (r) => {
    if (
      r.url().includes('old.invalid') ||
      (r.method() === 'POST' && /\/admin\/(draft|article|upload)/.test(r.url()))
    )
      writes.push(r.url());
  });
  const wxr =
    '<rss xmlns:wp="http://wordpress.org/export/1.2/" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><wp:wxr_version>1.2</wp:wxr_version>' +
    '<item><title>Imported WXR</title><link>https://old.invalid/post/</link><wp:post_type>post</wp:post_type><wp:status>publish</wp:status><wp:post_name>wxr-first</wp:post_name><wp:post_date_gmt>2017-02-01 00:00:00</wp:post_date_gmt><category domain="post_tag">Project</category><wp:postmeta><wp:meta_key>_thumbnail_id</wp:meta_key><wp:meta_value>42</wp:meta_value></wp:postmeta><content:encoded><![CDATA[<h2>Start</h2><!--more--><p><img src="/example.png"></p>]]></content:encoded></item>' +
    '<item><title>Protected WXR</title><wp:post_type>post</wp:post_type><wp:status>publish</wp:status><wp:post_password>do-not-copy</wp:post_password><content:encoded>Secret</content:encoded></item>' +
    '<item><title>Static page</title><wp:post_type>page</wp:post_type></item><item><wp:post_type>attachment</wp:post_type><wp:post_id>42</wp:post_id><wp:attachment_url>https://old.invalid/hero.jpg</wp:attachment_url></item></channel></rss>';
  await file(page, 'old.xml', wxr);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('checkbox', { name: 'Imported WXR' })).toBeChecked();
  await expect(dialog.getByRole('checkbox', { name: 'Protected WXR' })).not.toBeChecked();
  await expect(dialog.getByText('Static page')).toHaveCount(0);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(writes).toEqual([]);
  const response = page.waitForResponse(
    (r) => r.url().endsWith('/api/admin/draft') && r.request().method() === 'POST',
  );
  await button(page).click();
  const draft = (await (await response).json()).data;
  expect(draft).toMatchObject({
    title: 'Imported WXR',
    pathname: 'wxr-first',
    tags: ['Project'],
    cover: 'https://old.invalid/hero.jpg',
  });
  expect(new Date(draft.createdAt).toISOString()).toBe('2017-02-01T00:00:00.000Z');
  expect(draft.content).toContain('## Start');
  expect(draft.content).toContain('<!-- more -->');
  expect(draft.content).toContain('https://old.invalid/example.png');
  await dialog.getByRole('button', { name: /换文件|Change file/ }).click();
  await file(page, 'repeat.xml', wxr);
  await expect(dialog.getByText(/网址冲突|Conflicting slug/)).toBeVisible();
  await expect(button(page)).toBeDisabled();
  expect(writes).toHaveLength(1);
});
test('migration joins Ghost tags, retries a failed draft and exports a report without body text', async ({
  page,
}) => {
  await page.getByPlaceholder('https://blog.example.com').fill('https://old.invalid');
  await file(
    page,
    'ghost.json',
    JSON.stringify({
      db: [
        {
          data: {
            posts: [1, 2].map((id) => ({
              id,
              title: 'Ghost post ' + id,
              status: 'published',
              html: '<strong>Sample body</strong><img src="__GHOST_URL__/media/a.png">',
            })),
            tags: [{ id: 5, name: 'travel' }],
            posts_tags: [{ post_id: 1, tag_id: 5 }],
          },
        },
      ],
    }),
  );
  const seen: any[] = [];
  await page.route('**/api/admin/draft', (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    seen.push(route.request().postDataJSON());
    if (seen.length === 2) return route.fulfill({ json: { statusCode: 500, message: 'test' } });
    return route.continue();
  });
  await button(page).click();
  await expect(page.getByRole('dialog').getByText(/保存失败|Could not save/)).toBeVisible();
  await button(page).click();
  await expect(page.getByRole('dialog').getByText(/查看草稿|Open draft/)).toHaveCount(2);
  expect(seen.map((d) => d.title)).toEqual(['Ghost post 1', 'Ghost post 2', 'Ghost post 2']);
  expect(seen[0].tags).toEqual(['travel']);
  expect(seen[0].content).toContain('https://old.invalid/media/a.png');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /下载报告|Download report/ }).click();
  const body = await (await (await download).createReadStream()).toArray();
  const report = Buffer.concat(body).toString();
  expect(report).not.toContain('Sample body');
  expect(JSON.parse(report).rows.map((r: any) => r.status)).toEqual(['saved', 'saved']);
});
test('migration rejects DTDs and flags feed summaries and embeds', async ({ page }) => {
  await file(page, 'bad.xml', '<!DOCTYPE rss><rss><channel/></rss>');
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await file(
    page,
    'short.rss',
    '<rss><channel><item><title>Short story</title><description>Summary</description></item></channel></rss>',
  );
  await expect(page.getByRole('checkbox', { name: 'Short story' })).not.toBeChecked();
  await page.getByRole('button', { name: /换文件|Change file/ }).click();
  await file(
    page,
    'feed.atom',
    '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Atom post</title><content>Full story</content></entry><entry><title>Embed</title><content type="html"><![CDATA[<iframe src="https://old.invalid"></iframe>preview]]></content></entry></feed>',
  );
  await expect(page.getByRole('checkbox', { name: 'Atom post' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Embed' })).not.toBeChecked();
});

test('migration drop previews locally on demo without enabling writes', async ({ page }) => {
  await page.route('**/api/admin/meta', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    json.data.isDemo = true;
    await route.fulfill({ response, json });
  });
  await page.reload();
  await page.getByTestId('migration-drop').evaluate((el) => {
    const files = new DataTransfer();
    files.items.add(new File(['# Demo only\nBody'], 'demo.md'));
    el.dispatchEvent(
      new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: files }),
    );
  });
  await expect(page.getByRole('checkbox', { name: 'Demo only' })).toBeChecked();
  await expect(button(page)).toBeDisabled();
});
test('migration checks again after an interrupted response and does not duplicate the draft', async ({
  page,
}) => {
  await file(page, 'lost.md', '# Lost response\nBody');
  const writes: string[] = [];
  await page.route('**/api/admin/draft', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    writes.push(route.request().method());
    const response = await route.fetch();
    expect((await response.json()).data.id).toBeTruthy();
    await route.fulfill({ json: { statusCode: 500, message: 'simulated lost result' } });
  });
  await button(page).click();
  await expect(page.getByRole('dialog').getByText(/保存失败|Could not save/)).toBeVisible();
  await button(page).click();
  await expect(page.getByRole('dialog').getByText(/发现新冲突|New conflict/)).toBeVisible();
  await expect(button(page)).toBeDisabled();
  expect(writes).toEqual(['POST']);
});

test('migration guide samples open as draft previews', async ({ page }) => {
  for (const name of ['wordpress.xml', 'ghost.json', 'markdown.md', 'rss.rss']) {
    await page.getByTestId('migration-file').setInputFiles('docs/public/migration/' + name);
    await expect(
      page.getByRole('dialog').getByRole('checkbox', { name: /VanBlog ·/ }),
    ).toBeChecked();
    await expect(button(page)).toBeEnabled();
    await page.getByRole('button', { name: /换文件|Change file/ }).click();
  }
});
