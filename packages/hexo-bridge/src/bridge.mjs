import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

export function sanitizeFileSlug(article) {
  const raw = String(article.pathname || article.id || 'post').trim();
  const safe = raw
    .replace(/[\/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return safe || `post-${article.id || Date.now()}`;
}

export function formatHexoMarkdown(article, siteInfo = {}) {
  const slug = sanitizeFileSlug(article);
  const tags = Array.isArray(article.tags) ? article.tags.filter(Boolean) : [];
  const fm = [
    '---',
    `title: ${JSON.stringify(String(article.title || 'Untitled'))}`,
    `date: ${article.createdAt ? new Date(article.createdAt).toISOString() : new Date().toISOString()}`,
    `updated: ${article.updatedAt ? new Date(article.updatedAt).toISOString() : new Date().toISOString()}`,
    `abbrlink: ${JSON.stringify(slug)}`,
    `vanblog_id: ${Number(article.id) || 0}`,
  ];
  if (article.category) {
    fm.push(`categories:\n  - ${JSON.stringify(String(article.category))}`);
  }
  if (tags.length > 0) {
    fm.push(`tags:\n${tags.map((t) => `  - ${JSON.stringify(String(t))}`).join('\n')}`);
  }
  if (article.cover) {
    fm.push(`cover: ${JSON.stringify(String(article.cover))}`);
    fm.push(`index_img: ${JSON.stringify(String(article.cover))}`);
    fm.push(`banner_img: ${JSON.stringify(String(article.cover))}`);
  }
  if (Number(article.top) > 0) {
    fm.push(`sticky: ${Number(article.top)}`);
    fm.push(`top: ${Number(article.top)}`);
  }
  if (article.author || siteInfo.author) {
    fm.push(`author: ${JSON.stringify(String(article.author || siteInfo.author))}`);
  }
  fm.push('---', '');

  const body = String(article.content || '').trim();
  return `${fm.join('\n')}\n${body}\n`;
}

/**
 * Writes a VanBlog Headless CMS export payload cleanly into a Hexo project directory
 * (`source/_posts/vb-<slug>.md`, `source/about/index.md`, and `_config.vanblog.yml`),
 * removing stale `vb-*.md` files that were deleted or hidden in VanBlog.
 */
export function syncExportToHexoDir(exportData, hexoDir) {
  const postsDir = path.join(hexoDir, 'source', '_posts');
  fs.mkdirSync(postsDir, { recursive: true });

  const articles = Array.isArray(exportData?.articles) ? exportData.articles : [];
  const siteInfo = exportData?.siteInfo || {};
  const writtenFiles = new Set();

  for (const art of articles) {
    if (art.private || art.hidden) continue;
    const filename = `vb-${sanitizeFileSlug(art)}.md`;
    const filePath = path.join(postsDir, filename);
    fs.writeFileSync(filePath, formatHexoMarkdown(art, siteInfo), 'utf8');
    writtenFiles.add(filename);
  }

  // Clean up previously synced vb-*.md posts that no longer exist publicly
  let removed = 0;
  for (const entry of fs.readdirSync(postsDir)) {
    if (entry.startsWith('vb-') && entry.endsWith('.md') && !writtenFiles.has(entry)) {
      fs.unlinkSync(path.join(postsDir, entry));
      removed++;
    }
  }

  // Sync About page
  if (exportData?.about?.content) {
    const aboutDir = path.join(hexoDir, 'source', 'about');
    fs.mkdirSync(aboutDir, { recursive: true });
    const aboutMd = [
      '---',
      'title: "关于"',
      'type: "about"',
      '---',
      '',
      String(exportData.about.content).trim(),
      '',
    ].join('\n');
    fs.writeFileSync(path.join(aboutDir, 'index.md'), aboutMd, 'utf8');
  }

  // Write reference site metadata config
  const metaYml = [
    '# Auto-synced by @vanblog/hexo-bridge (safe to include in Hexo config)',
    `title: ${JSON.stringify(siteInfo.siteName || 'VanBlog')}`,
    `subtitle: ${JSON.stringify(siteInfo.siteDesc || '')}`,
    `description: ${JSON.stringify(siteInfo.siteDesc || '')}`,
    `author: ${JSON.stringify(siteInfo.author || 'Mereith')}`,
    `language: ${JSON.stringify(siteInfo.siteLanguage || 'zh-CN')}`,
    `url: ${JSON.stringify(siteInfo.baseUrl || '')}`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(hexoDir, '_config.vanblog.yml'), metaYml, 'utf8');

  return {
    written: writtenFiles.size,
    removed,
    postsDir,
  };
}

export async function fetchCmsExport(vanblogUrl) {
  const base = String(vanblogUrl || '').replace(/\/+$/, '');
  const endpoint = `${base}/api/public/cms/export`;
  const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${endpoint}: HTTP ${res.status}`);
  }
  const json = await res.json();
  return json?.data || json;
}

export async function pullFromVanBlog({ url, out }) {
  const data = await fetchCmsExport(url);
  return syncExportToHexoDir(data, out);
}

export function runHexoGenerate(hexoDir) {
  return new Promise((resolve, reject) => {
    const proc = spawn('npx', ['hexo', 'generate'], {
      cwd: hexoDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    proc.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`hexo generate exited with code ${code}`));
    });
    proc.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Starts a webhook listener + static server for `hexoDir/public`.
 * Configure VanBlog Settings -> Headless CMS -> Webhook URL = http://<host>:<port>/webhook
 */
export function startBridgeServer({ url, out, port = 4321, secret = '', skipBuild = false }) {
  let building = false;
  let queued = false;

  const rebuild = async (reason = 'manual') => {
    if (building) {
      queued = true;
      return;
    }
    building = true;
    try {
      console.log(`[vanblog-hexo-bridge] Syncing from ${url} (${reason})...`);
      const stats = await pullFromVanBlog({ url, out });
      console.log(`[vanblog-hexo-bridge] Synced ${stats.written} posts (removed ${stats.removed}).`);
      if (!skipBuild) {
        await runHexoGenerate(out);
        console.log('[vanblog-hexo-bridge] hexo generate complete.');
      }
    } catch (err) {
      console.error('[vanblog-hexo-bridge] Rebuild failed:', err.message);
    } finally {
      building = false;
      if (queued) {
        queued = false;
        rebuild('queued');
      }
    }
  };

  const publicDir = path.join(out, 'public');
  const server = http.createServer((req, res) => {
    const pathname = (req.url || '/').split('?')[0];
    if (req.method === 'POST' && pathname === '/webhook') {
      if (secret) {
        const provided =
          req.headers['x-vanblog-secret'] ||
          String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
        if (provided !== secret) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Invalid webhook secret' }));
          return;
        }
      }
      rebuild('webhook');
      res.writeHead(202, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, queued: true }));
      return;
    }

    // Serve Hexo public/ static output
    const rel = pathname.replace(/^\/+/, '');
    let target = path.join(publicDir, rel);
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      target = path.join(target, 'index.html');
    } else if (!fs.existsSync(target) && fs.existsSync(`${target}.html`)) {
      target = `${target}.html`;
    }
    if (!fs.existsSync(target) || !target.startsWith(path.resolve(publicDir))) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found (run hexo generate first)');
      return;
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache, must-revalidate' : 'public, max-age=3600',
    });
    fs.createReadStream(target).pipe(res);
  });

  server.listen(port, () => {
    console.log(`[vanblog-hexo-bridge] Listening on http://0.0.0.0:${port}`);
    console.log(`[vanblog-hexo-bridge] Webhook endpoint: POST http://0.0.0.0:${port}/webhook`);
    rebuild('startup');
  });
  return server;
}
