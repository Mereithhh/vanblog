// Run before publishing a product or documentation tag. No network unless --live is set.
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const { homepage, github, dockerHub, demo } = JSON.parse(read('docs/positioning.json'));
const version = 'v' + JSON.parse(read('package.json')).version;
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };
const brand = /AI-native blog\b/i;

// The docs, dashboard and reader ship independently, but share the README mark.
const logo = read('img/logo.svg');
const strokes = [...logo.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map(match => match[1]);
check(strokes.length > 0, 'img/logo.svg must include the VanBlog mark');
for (const [app, component] of [
  ['docs', 'src/components/Navbar.tsx'],
  ['packages/admin', 'src/components/Layout/AppShell.tsx'],
  ['packages/website', 'components/NavBar/EditionHeader.tsx'],
]) {
  const header = read(app + '/' + component);
  check(strokes.every(d => header.includes(`d="${d}"`)), app + ' navigation differs from img/logo.svg');
  check(read(app + '/public/logo.svg') === logo, app + ' logo differs from img/logo.svg');
  check(read(app + '/public/logo-16.svg') === read('docs/public/logo-16.svg'), app + ' tab icon differs from docs');
}

function identity(source, text) {
  check(brand.test(text), source + ' must identify VanBlog as an AI-native blog');
}
function agent(source, text) {
  check(/VanBlog Agent/.test(text), source + ' must introduce the built-in VanBlog Agent');
  check(/草稿|标签|標籤|评论|留言|draft|tag[s ]|comment/i.test(text), source + ' needs a concrete blog management example');
}

for (const [locale, page] of Object.entries(homepage)) {
  identity(locale + ' page title', page.title);
  check((locale === 'zh' ? /AI 时代的新博客/ : brand).test(page.headline), locale + ' hero lost the product positioning');
  agent(locale + ' introduction', page.description);
}
for (const file of ['README.md', 'README.zh-CN.md', 'docs/README.md', 'docs/en/README.md']) {
  const body = read(file);
  const first = body.match(/^tagline: (.+)$/m)?.[1] || body.match(/<strong>([^<]+)<\/strong><br\/>/)?.[1] || '';
  identity(file + ' opening line', first);
  agent(file, body.split(/^## (?:Start here|从第一篇文章开始)/m)[0]);
  check(body.includes('/releases/tag/' + version + ')'), file + ' must link to ' + version);
}
for (const file of ['docs/intro.md', 'docs/public/llms.txt', 'DOCKERHUB.md', 'docs/demo/welcome.md', 'docs/features/ai-mcp.md', 'docs/en/features/ai-mcp.md']) {
  const opening = read(file).slice(0, 650);
  identity(file, opening);
  agent(file, opening);
}
const about = [...read('packages/admin/src/lib/i18n.ts').matchAll(/^\s*aboutVanBlog:\s*(.+)$/gm)];
check(about.length === 3, 'Check all three dashboard About translations');
for (const [, text] of about) {
  identity('Dashboard About', text);
  agent('Dashboard About', text);
}
identity('Demo description', demo);
identity('GitHub About', github);
agent('GitHub About', github);
identity('Docker Hub summary', dockerHub);
check(dockerHub.length <= 100, 'Docker Hub summary exceeds 100 characters');
for (const file of ['CHANGELOG.md', 'docs/changelog.md']) {
  check(read(file).match(/^## \[([^\]]+)\]/m)?.[1] === version.slice(1), file + ' must start with ' + version);
}
const tag = process.argv.find(arg => arg.startsWith('--tag='))?.slice(6);
if (tag !== undefined) check(tag === version, 'Product tag ' + tag + ' must match ' + version);

if (process.argv.includes('--live')) {
  async function get(url, json = false) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(url + ' returned ' + res.status);
    return json ? res.json() : res.text();
  }
  const origin = 'https://vanblog.mereith.com';
  const repo = 'https://api.github.com/repos/Mereithhh/vanblog';
  const [project, release, image, index, demoMeta] = await Promise.all([
    get(repo, true), get(repo + '/releases/latest', true),
    get('https://hub.docker.com/v2/repositories/mereith/van-blog/', true), get(origin + '/llms.txt'),
    get('https://blog-demo.mereith.com/api/public/meta', true),
  ]);
  const meta = demoMeta.data.meta;
  check(meta.siteInfo.siteDesc === demo, 'Demo description differs from docs/positioning.json');
  check(meta.about.content.trim() === read('docs/demo/welcome.md').trim(), 'Demo About differs from docs/demo/welcome.md');
  check(project.description === github, 'GitHub About differs from docs/positioning.json');
  check(release.tag_name === version, 'GitHub latest release differs from ' + version);
  check(image.description === dockerHub, 'Docker Hub summary differs from docs/positioning.json');
  check(image.full_description?.trim() === read('DOCKERHUB.md').trim(), 'Docker Hub overview differs from DOCKERHUB.md');
  check(index.trim() === read('docs/public/llms.txt').trim(), 'Published llms.txt differs from source');
  for (const [lang, path] of [['zh', '/'], ['en', '/en/']]) {
    const html = await get(origin + path);
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    check(html.includes('<title>' + homepage[lang].title + '</title>'), lang + ' live title differs');
    check(schema.description === homepage[lang].description, lang + ' live description differs');
    check('v' + schema.softwareVersion === version, lang + ' live site has a different app version');
  }
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('AI-Native Blog positioning verified for ' + version + (process.argv.includes('--live') ? ' including live channels' : ''));
}
