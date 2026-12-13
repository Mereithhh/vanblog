import { GeoController } from './geo.controller';
import { RobotsController } from './robots.controller';

describe('GeoController & RobotsController (SEO + GEO)', () => {
  const articles = [
    {
      id: 1,
      pathname: 'hello-geo',
      title: 'Hello GEO',
      content: 'Intro text.\n\n<!-- more -->\n\n## Details\n\nClean markdown body.',
      category: 'Tech',
      tags: ['AI', 'GEO'],
      author: 'Mereith',
      hidden: false,
      private: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    },
    {
      id: 2,
      pathname: 'secret-post',
      title: 'Secret Post',
      content: 'TOP_SECRET_LEAK',
      category: 'Tech',
      tags: [],
      hidden: false,
      private: true,
    },
    {
      id: 3,
      pathname: 'hidden-post',
      title: 'Hidden Post',
      content: 'HIDDEN_LEAK',
      category: 'HiddenCat',
      tags: [],
      hidden: true,
      private: false,
    },
  ];

  const makeGeo = () =>
    new GeoController(
      { getAll: async () => articles } as any,
      { getAllCategories: async () => [{ name: 'Tech', hide: false, private: false }, { name: 'HiddenCat', hide: true, private: false }] } as any,
      {
        getAll: async () => ({
          siteInfo: {
            siteName: 'Mereith Blog',
            siteDesc: 'AI & Systems Engineering',
            baseUrl: 'https://www.mereith.com',
            author: 'Mereith',
          },
        }),
      } as any,
    );

  it('generates /llms.txt and /llms-full.txt excluding private and hidden articles', async () => {
    const geo = makeGeo();
    const llms = await geo.getLlmsTxt();
    expect(llms).toContain('# Mereith Blog');
    expect(llms).toContain('https://www.mereith.com/post/hello-geo.md');
    expect(llms).not.toContain('Secret Post');
    expect(llms).not.toContain('Hidden Post');

    const full = await geo.getLlmsFullTxt();
    expect(full).toContain('Clean markdown body.');
    expect(full).not.toContain('TOP_SECRET_LEAK');
    expect(full).not.toContain('HIDDEN_LEAK');
  });

  it('serves /post/:slug.md with Front Matter, canonical Link header, and blocks private posts', async () => {
    const geo = makeGeo();
    const headers: Record<string, string> = {};
    let sentBody = '';
    const res: any = {
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
      status: () => ({
        send: (body: string) => {
          sentBody = body;
        },
      }),
    };

    await geo.getPostMarkdown('hello-geo.md', res);
    expect(headers['Content-Type']).toContain('text/markdown');
    expect(headers['Link']).toBe('<https://www.mereith.com/post/hello-geo>; rel="canonical"');
    expect(headers['X-Robots-Tag']).toContain('noindex');
    expect(sentBody).toContain('title: "Hello GEO"');
    expect(sentBody).toContain('Clean markdown body.');

    await expect(geo.getPostMarkdown('secret-post.md', res)).rejects.toThrow();
  });

  it('generates standard JSON Feed v1.1 at /feed.json', async () => {
    const geo = makeGeo();
    const feed = await geo.getJsonFeed();
    expect(feed.version).toBe('https://jsonfeed.org/version/1.1');
    expect(feed.items).toHaveLength(1);
    expect(feed.items[0].title).toBe('Hello GEO');
  });

  it('renders AI crawler policy presets in robots.txt', async () => {
    const robots = new RobotsController(
      {} as any,
      {
        getAll: async () => ({
          siteInfo: {
            baseUrl: 'https://www.mereith.com',
            aiCrawlerPolicy: 'search_only',
          },
        }),
      } as any,
    );
    const txt = await robots.getRobotsTxt();
    expect(txt).toContain('User-agent: OAI-SearchBot');
    expect(txt).toContain('User-agent: GPTBot\nDisallow: /');
    expect(txt).toContain('Sitemap: https://www.mereith.com/sitemap.xml');
  });
});
