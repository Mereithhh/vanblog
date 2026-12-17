import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { config } from 'src/config';
import { RssProvider } from '../provider/rss/rss.provider';
import { SiteMapProvider } from '../provider/sitemap/sitemap.provider';
import { writeStyledXml, xmlPreview } from './xmlPreview';

const navigation = {
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Dest': 'document',
  Accept: 'text/html,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

describe('XML previews (#168)', () => {
  const prevStatic = config.staticPath;
  let root: string;
  let rss: string;
  let app: express.Express;

  beforeEach(() => {
    root = config.staticPath = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-xml-'));
    rss = path.join(root, 'rss');
    fs.mkdirSync(rss);
    app = express();
    app.use(xmlPreview(root));
    app.use(express.static(root));
  });

  afterEach(() => {
    config.staticPath = prevStatic;
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('renders escaped titles, canonical URLs and dates from the public feed without article HTML', async () => {
    const articles = [
      {
        title: '<script>alert(1)</script> & news',
        pathname: 'first-post',
        createdAt: new Date('2026-01-03T00:00:00Z'),
        updatedAt: new Date('2026-01-05T00:00:00Z'),
        content: 'private text',
      },
    ];
    const provider = new RssProvider(
      {
        getAll: async () => articles,
        redactLockedPublicContent: async () => [{ ...articles[0], content: 'public placeholder' }],
      } as any,
      {
        getAll: async () => ({
          siteInfo: { author: 'Van', siteName: 'My & Blog', baseUrl: 'blog.example' },
        }),
      } as any,
      { getWalineSetting: async () => ({}) } as any,
      { renderMarkdown: (s: string) => s, getDescription: (s: string) => s } as any,
    );
    await provider.generateRssFeedFn();
    for (const [kind, date] of [
      ['feed', '05 Jan 2026'],
      ['atom', '2026-01-03'],
    ]) {
      const url = `/rss/${kind}.xml`;
      const address = `https://blog.example/${kind}.xml`;
      const xml = await request(app).get(url).expect(200);
      expect(xml.text).toContain(`href="${address}"`);
      expect(xml.text).toContain('public placeholder');
      expect(xml.text).not.toContain('private text');
      const preview = await request(app).get(url).set(navigation).expect(200);
      expect(preview.headers['cache-control']).toContain('no-store');
      expect(preview.text).toContain(`<code>${address}</code>`);
      expect(preview.text).toContain('href="https://blog.example/post/first-post"');
      expect(preview.text).toContain(`<time>${date}</time>`);
      expect(preview.text).toContain('My &amp; Blog');
      expect(preview.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; news');
      expect(preview.text).not.toMatch(/<script>|private text|public placeholder/);
    }
  });

  it('uses the sitemap URLs and localizes the HTML and the XSL template', async () => {
    const provider = new SiteMapProvider(null, null, null, null, {
      getSiteInfo: async () => ({ baseUrl: 'https://blog.example/' }),
    } as any);
    jest.spyOn(provider, 'getSiteUrls').mockResolvedValue(['/', '/post/a', '/tag/随笔']);
    await provider.generateSiteMapFn();
    const url = '/sitemap/sitemap.xml';
    const xml = await request(app).get(url).expect(200);
    const headers = { ...navigation, 'Accept-Language': 'zh-TW,en;q=0.8' };
    const preview = await request(app).get(url).set(headers).expect(200);
    const sheet = await request(app).get('/rss/sitemap.xsl').set(headers).expect(200);
    expect(preview.text).toContain('網站地圖');
    expect(sheet.text).toContain('網站地圖');
    expect(sheet.headers.vary).toContain('Accept-Language');
    expect(preview.text).toContain('<small>3</small>');
    for (const [, loc] of xml.text.matchAll(/<loc>(.*?)<\/loc>/g)) {
      expect(preview.text).toContain(`href="${loc}"`);
    }
  });

  it('keeps XML for non-navigation, explicit XML and raw requests', async () => {
    writeStyledXml(rss, 'feed', '<rss/>', []);
    const url = '/rss/feed.xml';
    for (const headers of [
      { ...navigation, 'Sec-Fetch-Mode': 'cors' },
      { ...navigation, 'Sec-Fetch-Dest': 'empty' },
      { ...navigation, Accept: 'application/xml,text/html;q=0' },
    ]) {
      await request(app).get(url).set(headers).expect('Content-Type', /xml/);
    }
    await request(app)
      .get(url + '?raw=1')
      .set(navigation)
      .expect('Content-Type', /xml/);
    const html = await request(app).get(url).set(navigation).expect(200);
    expect(html.text).toContain('Nothing to display yet.');
  });

  it('falls back to XML during an upgrade or when the preview is stale', async () => {
    const url = '/rss/feed.xml';
    fs.writeFileSync(path.join(rss, 'feed.xml'), '<rss/>');
    await request(app).get(url).set(navigation).expect(200, '<rss/>');
    const old = path.join(rss, 'feed.en.html');
    fs.writeFileSync(old, 'stale');
    fs.utimesSync(old, 1, 1);
    await request(app).get(url).set(navigation).expect(200, '<rss/>');
  });

  it('skips unsafe links and drops removed entries on refresh', async () => {
    const preview = () => request(app).get('/rss/atom.xml').set(navigation).expect(200);
    writeStyledXml(rss, 'atom', '<feed/>', [
      { url: 'javascript:alert(1)' },
      { url: 'https://blog.example/path?x=1&y=2', title: 'first entry' },
    ]);
    const html = (await preview()).text;
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="https://blog.example/path?x=1&amp;y=2"');
    writeStyledXml(rss, 'atom', '<feed/>', []);
    expect((await preview()).text).not.toContain('first entry');
  });
});
