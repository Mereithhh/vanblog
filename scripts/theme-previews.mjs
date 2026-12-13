// Build once with pnpm build. No running API, user data or live theme activation is needed.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'production';
const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
const website = createRequire(new URL('../packages/website/package.json', import.meta.url));
const { createElement: h } = website('react');
const { renderToStaticMarkup } = website('react-dom/server');
// Use the same context instance as the compiled Pages Router.
const { RouterContext } = website('next/dist/server/future/route-modules/pages/module.compiled')
  .vendored.contexts.RouterContext;
const { default: Home } = await website('./.next/server/pages/index.js');
const { default: Reader } = await website('./.next/server/pages/post/[id].js');
const { pages } = website('./.next/build-manifest.json');
const { BUILTIN_THEMES, THEME_LAYOUT_BLUEPRINTS, ThemeProvider } =
  website('../server/dist/provider/theme/theme.provider.js');
const compiler = new ThemeProvider(null, null);
const styles = [...new Set([...pages['/_app'], ...pages['/'], ...pages['/post/[id]']])]
  .filter(file => file.endsWith('.css'))
  .map(file => readFileSync(join(root, 'packages/website/.next', file), 'utf8')).join('\n');
assert(styles.includes('.journal-entry') && styles.includes('.reader-title'));

const articles = [
  ['给博客做一次减法', '随笔', '我把过去几年的文章导出，按最后修改时间排了一遍。排在最前面的，居然是一篇三年前写的备份笔记。'],
  ['从东海岸骑到樟宜', '骑行', '早上六点半出门，沿着海边一直向东。快到码头时，天空刚好从深蓝变成了橘色。'],
  ['给家里的照片做一份异地备份', '技术', '两块硬盘里存了八年的照片。第一次试着恢复文件，我才发现有一个目录从来没同步过。'],
  ['我的书桌与窗外的雨', '随笔', '搬家以后，书桌从墙角挪到了窗前。下午三点，第一场雨落在对面的铁皮屋顶上。'],
  ['一段定时任务为什么跑了两次', '技术', '凌晨的两封邮件只差了三秒。我翻了两台机器的日志，发现旧机器上还留着一份定时任务。'],
].map(([title, category, content], i) => ({
  id: i + 1, title, category, content, tags: [category, '手记'],
  createdAt: '2026-05-0' + (9-i), updatedAt: '2026-05-10',
}));
articles[0].content += [
  '', '<!-- more -->', '## 读者会回来找什么？',
  '每次换电脑，我都会回到那篇笔记，复制命令，再把这次踩过的坑补上。上周有位读者留言，说他也把这篇文章放进了书签栏。',
  '> 好的笔记，经得起半年后再打开一次。',
  '## 把目录留给长文章', '小记直接写完。长文章分成几节，给每一节起一个能单独看懂的标题。',
  '~~~ts\nconst notes = posts.filter(post => post.tags.includes("手记"));\n~~~',
  '## 留一个可以回来的地方', '我在旧文末尾加上了修订日期和相关文章。下次有人从搜索引擎进来，就知道这条经验还适不适用。',
].join('\n\n');
const author = 'Mereith';
const categories = [...new Set(articles.map(a => a.category))];
const menus = [['首页', '/'], ['标签', '/tag'], ['分类', '/category'], ['时间线', '/timeline'], ['关于', '/about']]
  .map(([name, value], id) => ({ id, name, value, level: 0 }));
const router = { asPath: '/', pathname: '/', events: { on() {}, off() {} } };
const entries = BUILTIN_THEMES.map(theme => {
  const id = theme.themeId;
  const layoutProps = {
    siteName: '海风手记', siteDesc: '写代码，拍照片，记录在海岛生活的日子。', author,
    siteLanguage: 'zh-CN', since: '2021-01-01', version: 'v' + website('../../package.json').version,
    headerLeftContent: 'siteName', showAdminButton: 'false', showSubMenu: 'false', showRSS: 'true',
    showFriends: 'false', showCopyRight: 'false', showDonateButton: 'false', enableComment: 'false',
    defaultTheme: 'auto', menus, categories, articlesPerPage: 5, socials: [],
    activeThemeId: id, activeThemeLayout: theme.manifest.layout || THEME_LAYOUT_BLUEPRINTS[id],
  };
  const authorCardProps = {
    author, desc: layoutProps.siteDesc, postNum: articles.length, tagNum: 4, catelogNum: categories.length,
    showSubMenu: 'false', showRSS: 'true', socials: [], logo: '', logoDark: '',
  };
  const render = (page, props) => renderToStaticMarkup(
    h(RouterContext.Provider, { value: router }, h(page, { layoutProps, ...props })),
  );
  const home = render(Home, { authorCardProps, currPage: 1, articles });
  const reader = render(Reader, { article: articles[0], author, pay: [], payDark: [], showSubMenu: 'false' });
  for (const html of [home, reader]) {
    assert(html.includes('data-vanblog-theme="' + id + '"') && html.includes(articles[0].title), id);
    assert(!/<script\b/i.test(html), id);
  }
  assert(home.includes(articles.at(-1).title), id);
  assert(reader.includes('id="toc-container"') && reader.includes('class="reader-title"') &&
    reader.includes('我在旧文末尾加上了修订日期'), id);
  return { id, name: theme.name, home, reader, css: compiler.compileThemeCss(theme) };
});

function preview(entry, kind, mode, css) {
  return '<!doctype html><html lang="zh-CN" class="' + mode + '"><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">' +
    '<style>' + css + '\n' + entry.css + '\nbody{min-height:100vh} a,button{pointer-events:none}</style>' +
    '<body inert>' + entry[kind] + '</body></html>';
}
const data = JSON.stringify({ entries, styles }).replaceAll('<', '\\u003c');
const template = readFileSync(new URL('./theme-previews.html', import.meta.url), 'utf8');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'vanblog-preview.html'), template
  .replace('/* render */', () => preview.toString())
  .replace('/* data */', () => data));
console.log('Previewed ' + entries.length + ' home and article layouts in dist/vanblog-preview.html');

if (process.argv.includes('--screenshots')) {
  const { chromium } = await import('@playwright/test');
  const sharp = website('sharp');
  const folder = join(out, 'themes');
  mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    for (const entry of entries) {
      for (const mode of ['light', 'dark']) {
        await page.setContent(preview(entry, 'home', mode, styles));
        await page.locator('main').waitFor();
        const file = join(folder, entry.id + '-' + mode + '.webp');
        await sharp(await page.screenshot({ animations: 'disabled' })).webp({ quality: 86 }).toFile(file);
      }
    }
  } finally {
    await browser.close();
  }
}
