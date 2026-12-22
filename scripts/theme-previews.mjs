// Build once with pnpm build. No running API, user data or live theme activation is needed.
import { createRequire } from 'node:module';
import { showcaseOrder } from './theme-order.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'production';
const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
const website = createRequire(new URL('../packages/website/package.json', import.meta.url));
const { createElement: h } = website('react');
const { load } = createRequire(new URL('../packages/server/package.json', import.meta.url))('cheerio');
const { renderToStaticMarkup } = website('react-dom/server');
// Use the same context instance as the compiled Pages Router.
const { RouterContext } = website('next/dist/server/future/route-modules/pages/module.compiled')
  .vendored.contexts.RouterContext;
const { default: Home, getStaticProps: getHome } = await website('./.next/server/pages/index.js');
const { default: Reader, getStaticProps: getReader } = await website('./.next/server/pages/post/[id].js');
const { pages } = website('./.next/build-manifest.json');
const { BUILTIN_THEMES, THEME_SEEDS, THEME_LAYOUT_BLUEPRINTS, ThemeProvider } =
  website('../server/dist/provider/theme/theme.provider.js');
const compiler = new ThemeProvider(null, null);
const { mountGallery } = website('./components/ThemeLayouts/gallery.js');
const { mountMotion } = website('./components/ThemeLayouts/motion.js');
const styles = [...new Set([...pages['/_app'], ...pages['/'], ...pages['/post/[id]']])]
  .filter(file => file.endsWith('.css'))
  .map(file => readFileSync(join(root, 'packages/website/.next', file), 'utf8'))
  .concat(readFileSync(join(root, 'packages/website/public/studio.css'), 'utf8'))
  .concat(readFileSync(join(root, 'packages/website/public/motion.css'), 'utf8'))
  .concat(readFileSync(join(root, 'packages/website/public/gallery.css'), 'utf8'))
  .concat(BUILTIN_THEMES.filter(t => t.manifest.layout?.shell === 'motion')
    .map(t => readFileSync(join(root, 'packages/website/public/motion', t.manifest.layout.header + '.css'), 'utf8')))
  .join('\n');
assert(styles.includes('.journal-entry') && styles.includes('.reader-title'));

const samples = [
  ['给博客做一次减法', '随笔', '我把过去几年的文章导出，按最后修改时间排了一遍。排在最前面的，居然是一篇三年前写的备份笔记。'],
  ['从东海岸骑到樟宜', '骑行', '早上六点半出门，沿着海边一直向东。快到码头时，天空刚好从深蓝变成了橘色。'],
  ['给家里的照片做一份异地备份', '技术', '两块硬盘里存了八年的照片。第一次试着恢复文件，我才发现有一个目录从来没同步过。'],
  ['我的书桌与窗外的雨', '随笔', '搬家以后，书桌从墙角挪到了窗前。下午三点，第一场雨落在对面的铁皮屋顶上。'],
  ['一段定时任务为什么跑了两次', '技术', '凌晨的两封邮件只差了三秒。我翻了两台机器的日志，发现旧机器上还留着一份定时任务。'],
].map(([title, category, content], i) => ({
  id: i + 1, title, category, content, tags: [category, '手记'],
  createdAt: '2026-05-0' + (9-i), updatedAt: '2026-05-10',
}));
samples[0].content += [
  '', '<!-- more -->', '## 读者会回来找什么？',
  '每次换电脑，我都会回到那篇笔记，复制命令，再把这次踩过的坑补上。上周有位读者留言，说他也把这篇文章放进了书签栏。',
  '> 好的笔记，经得起半年后再打开一次。',
  '## 把目录留给长文章', '小记直接写完。长文章分成几节，给每一节起一个能单独看懂的标题。',
  '~~~ts\nconst notes = posts.filter(post => post.tags.includes("手记"));\n~~~',
  '## 留一个可以回来的地方', '我在旧文末尾加上了修订日期和相关文章。下次有人从搜索引擎进来，就知道这条经验还适不适用。',
].join('\n\n');
// Generated sample photos are bundled only with the preview. A live blog supplies its own covers.
const gallerySamples = samples.map((article, i) => {
  const name = [null, 'ride', 'archive', 'rain', null][i];
  if (!name) return article;
  const image = readFileSync(join(root, 'scripts/fixtures/photo-journal', name + '.webp'));
  const content = name === 'ride' ? [
    article.content, '<!-- more -->', '## 沿海向东',
    '小路上的雨水还没干，车轮碾过去，溅起一道细细的水线。',
    '## 码头的日出', '太阳刚露出海面，我把车停在树下，等第一艘船开过。',
  ].join('\n\n') : article.content;
  return { ...article, content, cover: 'data:image/webp;base64,' + image.toString('base64') };
});
// Put the three photographs in the middle of the fan, with text-only prints at its edges.
const filmSamples = [gallerySamples[1], gallerySamples[2], samples[0], samples[4], gallerySamples[3]];
const researchSamples = [
  ['低照度下的城市步行路径识别', '论文', '用街景序列和路网拓扑联合估计夜间步行路径，讨论遮挡与光照变化造成的误差。', '计算机视觉'],
  ['开放街区观测计划', '项目', '整理多季节采集的步行路线和街景样本，提供可复现的标注流程。', '开放数据'],
  ['从街景重建公共空间的可达性', '论文', '对比不同城市尺度下的采样方法，分析路网稀疏性对模型迁移的影响。', '空间计算'],
  ['如何记录一次失败的实验', '研究笔记', '分开记录假设、参数和环境，让下一轮实验知道从哪里开始。', '可复现研究'],
  ['街道绿量的交互式地图', '项目', '在同一个地图上对照树冠覆盖、行人视野和季节。', '数据可视化'],
].map(([title, category, content, tag], i) => ({
  ...samples[i], title, category, tags: [tag], createdAt: (2026 - Math.floor(i / 2)) + '-04-12',
  content: i ? content : [content, '<!-- more -->', '## 问题', '街灯明暗差异很大，同一条路在夜间呈现不同的轮廓。',
    '## 方法', '将连续图像和道路连接关系共同建模，分别评估转弯处和遮挡区域的匹配误差。',
    '## 局限', '样本以步行街为主，跨街区迁移仍需单独验证。'].join('\n\n'),
}));
const menus = [['首页', '/'], ['标签', '/tag'], ['分类', '/category'], ['时间线', '/timeline'], ['关于', '/about']]
  .map(([name, value], id) => ({ id, name, value, level: 0 }));
const router = { asPath: '/', pathname: '/', events: { on() {}, off() {} } };
const logo = 'data:image/svg+xml;base64,' +
  readFileSync(join(root, 'packages/website/public/logo.svg')).toString('base64') + '#avatar';
// Exercise the production static-generation paths with offline fixtures. Never query a live blog.
async function prepareSamples(layout, articles, featured) {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async input => {
      const path = new URL(input).pathname;
      const data = {
        '/api/public/meta': {
          meta: { siteInfo: layout, categories: layout.categories, socials: [] },
          activeTheme: { themeId: layout.activeThemeId, layout: layout.activeThemeLayout },
          tags: [], totalArticles: articles.length,
        },
        '/api/public/article': { articles, total: articles.length },
        ['/api/public/article/' + featured.id]: { article: featured },
      }[path];
      assert(data, 'Missing preview fixture for ' + path);
      return Response.json({ statusCode: 200, data });
    };
    const home = await getHome();
    const reader = await getReader({ params: { id: String(featured.id) } });
    return { cards: home.props.articles, post: reader.props };
  } finally {
    globalThis.fetch = original;
  }
}

const entries = [];
// Check the official demo separately so release notices never enter the public theme previews.
const demoHomes = new Map();
for (const theme of THEME_SEEDS) {
  const id = theme.themeId;
  const academic = id === 'research-folio';
  const articles = academic ? researchSamples : id === 'photo-journal' ? gallerySamples
    : id === 'film-arc' ? filmSamples : samples;
  const author = academic ? '林知遥' : 'Mereith';
  const categories = [...new Set(articles.map(a => a.category))];
  const layoutProps = {
    siteName: '海风手记', siteDesc: '写代码，拍照片，记录在海岛生活的日子。', author,
    ...(academic ? {
      siteName: '城市计算研究札记',
      siteDesc: '我研究城市街景与步行体验，关注计算机视觉、开放数据和可复现的空间分析。',
      research: { ...theme.config, affiliation: '城市计算实验室 · 研究员', cvUrl: '/cv.pdf', scholarUrl: 'https://example.org/profile' },
    } : {}),
    siteLanguage: 'zh-CN', since: '2021-01-01', version: 'v' + website('../../package.json').version,
    headerLeftContent: 'siteName', showAdminButton: 'false', showSubMenu: 'false', showRSS: 'true',
    showFriends: 'false', showCopyRight: 'false', showDonateButton: 'false', enableComment: 'false',
    defaultTheme: 'auto', menus, categories, articlesPerPage: 5, socials: [],
    // Offline previews have no endpoint to resolve the view counter.
    showViewCount: 'false',
    activeThemeId: id, activeThemeLayout: theme.manifest.layout || THEME_LAYOUT_BLUEPRINTS[id],
  };
  const authorCardProps = {
    author, desc: layoutProps.siteDesc, postNum: articles.length, tagNum: 4, catelogNum: categories.length,
    showSubMenu: 'false', showRSS: 'true', socials: [], logo: id === 'default' ? logo : '', logoDark: '',
  };
  const render = (page, props) => renderToStaticMarkup(
    h(RouterContext.Provider, { value: page === Home ? router : { ...router, asPath: '/post/1', pathname: '/post/[id]' } }, h(page, { layoutProps, ...props })),
  );
  const featured = articles.find(a => a.cover) || articles[0];
  const { cards, post } = await prepareSamples(layoutProps, articles, featured);
  const home = render(Home, { authorCardProps, currPage: 1, articles: cards });
  const demo = render(Home, {
    layoutProps: { ...layoutProps, demo: true, baseUrl: 'https://blog-demo.mereith.com' },
    authorCardProps, currPage: 1, articles: cards,
  });
  assert(!home.includes('data-release-bar') && !home.includes('class="demo-login"'), id);
  assert(demo.includes('data-release-bar') && demo.indexOf('data-release-bar') < demo.indexOf('id="nav"'), id);
  assert(demo.includes('class="demo-login"') && !demo.includes('demo / demo'), id);
  demoHomes.set(id, demo);
  const reader = render(Reader, { ...post, layoutProps, author, pay: [], payDark: [], showSubMenu: 'false' });
  for (const html of [home, reader]) {
    assert(html.includes('data-vanblog-theme="' + id + '"') && html.includes(featured.title), id);
    assert(html.includes('data-header="' + layoutProps.activeThemeLayout.header + '"'), id);
    assert.equal((html.match(/id="nav"/g) || []).length, 1, id);
    assert(!html.includes("data-article-viewer"), id);
    assert(!/<script\b/i.test(html), id);
  }
  assert(home.includes(articles[0].title) && home.includes(articles.at(-1).title), id);
  if (id === 'photo-journal') assert.equal((home.match(/<figure/g) || []).length, 3);
  assert(reader.includes('id="toc-container"') && reader.includes('class="reader-title"') &&
    reader.includes(academic ? '跨街区迁移' : featured.cover ? '码头的日出' : '我在旧文末尾加上了修订日期'), id);
  if (academic) for (const group of ['publications', 'projects', 'researchNotes']) {
    assert(home.includes('data-section="' + group + '"'));
  }
  if (BUILTIN_THEMES.includes(theme)) entries.push({
    id, name: theme.name, en: theme.manifest.i18n?.en?.name || theme.name,
    home: motionPoster(home), reader, css: compiler.compileThemeCss(theme),
  });
}

// Comparison tiles are sandboxed and inert. Show the initial selection even without a controller.
function motionPoster(html) {
  if (!html.includes('data-theme-shell="motion"')) return html;
  const $ = load(html, null, false);
  const rows = $('.motion-journal article.journal-entry');
  // The active frame clears data-still according to its own motion preference on mount.
  $('.motion-journal').attr({ 'data-ready': '', 'data-still': '' });
  $('.motion-title').text(rows.first().find('h2 a').text());
  $('.motion-excerpt').text(rows.first().find('.journal-copy > p').text());
  $('[data-subject]').each((i, node) => { $(node).text(rows.eq(i).find('h2 a').text()); });
  return $.html();
}

function preview(entry, kind, mode, css) {
  return '<!doctype html><html lang="zh-CN" class="' + mode + '"><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">' +
    '<style>' + css + '\n' + entry.css + '\nbody{min-height:100vh} a,body[inert] button{pointer-events:none} .motion-read{display:none}</style>' +
    '<body inert>' + entry[kind] + '</body></html>';
}
const template = readFileSync(new URL('./theme-previews.html', import.meta.url), 'utf8');
mkdirSync(out, { recursive: true });
function writeGallery(filename, entries, motionOnly = false) {
  const data = JSON.stringify({ entries, styles, motionOnly }).replaceAll('<', '\\u003c');
  writeFileSync(join(out, filename), template
    .replace('/* gallery */', () => mountGallery.toString())
    .replace('/* motion */', () => mountMotion.toString())
    .replace('/* render */', () => preview.toString())
    .replace('/* data */', () => data));
}
const showcase = showcaseOrder(entries, entry => entry.id);
writeGallery('vanblog-preview.html', showcase);
// Load only the selected homepage when someone interacts with the docs showcase.
mkdirSync(join(out, 'themes'), { recursive: true });
for (const entry of showcase) {
  if (!/data-theme-shell="(motion|gallery)"/.test(entry.home)) continue;
  writeGallery('themes/' + entry.id + '.html', [{ ...entry, reader: '' }]);
}
const animated = showcase.filter(entry => entry.home.includes('data-theme-shell="motion"'));
if (animated.length) writeGallery('vanblog-motion.html', animated, true);
console.log('Previewed ' + entries.length + ' home and article layouts in dist/vanblog-preview.html');

if (process.argv.includes('--screenshots')) {
  const { chromium } = await import('@playwright/test');
  const sharp = website('sharp');
  const folder = join(out, 'themes');
  mkdirSync(folder, { recursive: true });
  const endpoint = process.env.PW_TEST_CONNECT_WS_ENDPOINT;
  const browser = endpoint ? await chromium.connect(endpoint) : await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    for (const entry of entries) {
      await page.setContent(preview({ ...entry, home: demoHomes.get(entry.id) }, 'home', 'dark', styles));
      for (const width of [390, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const fits = await page.evaluate(() => {
          const rect = selector => document.querySelector(selector).getBoundingClientRect();
          const bar = rect('[data-release-bar]');
          const nav = rect('#nav');
          const action = rect(innerWidth < 1024 ? 'button[aria-controls="nav-mobile"]' : '.demo-login');
          return bar.top === 0 && bar.height > 0 && (bar.bottom <= nav.top || bar.left >= nav.right) &&
            action.width > 0 && action.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1;
        });
        assert(fits, entry.id + ' demo header at ' + width);
      }
      for (const mode of ['light', 'dark']) {
        await page.setContent(preview(entry, 'home', mode, styles));
        await page.locator('main').waitFor();
        const file = join(folder, entry.id + '-' + mode + '.webp');
        await sharp(await page.screenshot({ animations: 'disabled' })).webp({ quality: 86 }).toFile(file);
      }
      // Unbroken names can enlarge a column even when the document clips overflow.
      for (const kind of ['home', 'reader']) {
        await page.setContent(preview(entry, kind, 'light', styles));
        await page.locator('.edition-brand span, .journal-meta > a, .reader-title').evaluateAll(nodes => {
          for (const node of nodes) node.textContent = 'LongNameWithoutSpaces'.repeat(4);
        });
        for (const width of [320, 820, 1024, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          const fits = await page.evaluate(() =>
            [...document.querySelectorAll('html, .edition, .edition-identity, .journal-meta, .reader-title')]
              .every(el => el.scrollWidth <= el.clientWidth + 1));
          assert(fits, entry.id + ' ' + kind + ' long names at ' + width);
        }
      }
    }
  } finally {
    await browser.close();
  }
}
