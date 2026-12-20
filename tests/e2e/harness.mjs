#!/usr/bin/env node
/**
 * Full-stack VanBlog E2E Test Harness:
 * Boots real built NestJS server (SQLite via Drizzle ORM) + real built Next.js 14 standalone website
 * + built Admin SPA + local OpenAI stub + Caddy-equivalent reverse proxy on 127.0.0.1:3180.
 */
import { createPublicKey, verify } from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

const GATEWAY_PORT = Number(process.env.E2E_GATEWAY_PORT || 3180);
const SERVER_PORT = Number(process.env.E2E_SERVER_PORT || 3000);
const WEBSITE_PORT = Number(process.env.E2E_WEBSITE_PORT || 3001);
const AI_MOCK_PORT = Number(process.env.E2E_AI_MOCK_PORT || 3189);

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-e2e-'));
const staticPath = path.join(tmpRoot, 'static');
const logPath = path.join(tmpRoot, 'log');
const codeRunnerPath = path.join(tmpRoot, 'codeRunner');
const sqlitePath = path.join(tmpRoot, 'data', 'vanblog.db');
fs.mkdirSync(staticPath, { recursive: true });
fs.mkdirSync(logPath, { recursive: true });
fs.mkdirSync(codeRunnerPath, { recursive: true });
fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });

const adminDistDir = path.join(repoRoot, 'packages/admin/dist');
const serverEntry = path.join(repoRoot, 'packages/server/dist/main.js');
// Next writes regenerated pages into standalone. Give each fresh SQLite
// instance its own copy so a repeated run cannot serve a previous test's HTML.
const builtWebsite = path.join(repoRoot, 'packages/website/.next/standalone');
const websiteStandaloneDir = path.join(tmpRoot, 'standalone');
fs.cpSync(builtWebsite, websiteStandaloneDir, { recursive: true, verbatimSymlinks: true });
const websiteStaticSrc = path.join(repoRoot, 'packages/website/.next/static');
const websitePublicSrc = path.join(repoRoot, 'packages/website/public');

// Ensure standalone website has static & public assets copied (just like Dockerfile)
const standaloneNextStatic = path.join(websiteStandaloneDir, 'packages/website/.next/static');
const standalonePublic = path.join(websiteStandaloneDir, 'packages/website/public');
if (fs.existsSync(websiteStaticSrc) && !fs.existsSync(standaloneNextStatic)) {
  fs.cpSync(websiteStaticSrc, standaloneNextStatic, { recursive: true });
}
if (fs.existsSync(websitePublicSrc) && !fs.existsSync(standalonePublic)) {
  fs.cpSync(websitePublicSrc, standalonePublic, { recursive: true });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

// 1. Local OpenAI-compatible mock server for deterministic AI Polish E2E
const aiServer = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const raw = Buffer.concat(chunks).toString('utf8');
    let body = {};
    try {
      body = JSON.parse(raw || '{}');
    } catch {
      body = {};
    }
    if (req.url === '/v1/edit') {
      const key = createPublicKey({
        format: 'der',
        type: 'spki',
        key: Buffer.concat([
          Buffer.from('302a300506032b6570032100', 'hex'),
          Buffer.from(body.key, 'base64'),
        ]),
      });
      const valid = verify(null, Buffer.from(raw), key, Buffer.from(req.headers['x-signature'], 'base64'));
      if (!valid || body.host !== 'blog.example.org' || 'instruction' in body || 'title' in body) {
        res.writeHead(403);
        res.end('{}');
        return;
      }
      res.end(JSON.stringify({ trace: body.nonce, result: ({outline:'## 起点\n\n为什么开始？',tags:'["散步","生活","散步"]',summary:'关于散步的随笔。'})[body.action] || '改稿：' + body.content, remaining: 9 }));
      return;
    }
    const userMsg = body.messages?.[body.messages.length - 1]?.content || '';
    const isTest = userMsg.includes('Reply with OK');
    const content = isTest
      ? 'OK'
      : `[AI 润色完成]\n\n${userMsg.replace(/^[\s\S]*正文内容：\n/, '').trim()}\n\n> 本段落已由 VanBlog AI 助手润色优化。`;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        id: 'chatcmpl-e2e',
        object: 'chat.completion',
        model: body.model || 'gpt-4o-mini',
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 20, completion_tokens: 30, total_tokens: 50 },
      }),
    );
  });
});

// 2. Spawn real NestJS server in SQLite mode
const logStream = fs.createWriteStream(path.join(logPath, 'vanblog-stdio.log'), { flags: 'a' });
const serverProc = spawn('node', [serverEntry], {
  cwd: path.join(repoRoot, 'packages/server'),
  env: {
    ...process.env,
    NODE_ENV: 'production',
    VANBLOG_COMMUNITY_AI_URL: 'http://127.0.0.1:' + Number(process.env.E2E_COMMUNITY_PORT || AI_MOCK_PORT),
    VAN_BLOG_DATABASE_DRIVER: 'sqlite',
    VAN_BLOG_SQLITE_PATH: sqlitePath,
    VAN_BLOG_STATIC_PATH: staticPath,
    VAN_BLOG_LOG: logPath,
    VAN_BLOG_CODERUNNER_PATH: codeRunnerPath,
    VAN_BLOG_PLUGINRUNNER_PATH: codeRunnerPath,
    VANBLOG_DISABLE_WEBSITE: 'true',
    VANBLOG_WEBSITE_PORT: String(WEBSITE_PORT),
    VANBLOG_ENABLE_ISR: 'true',
    VAN_BLOG_VERSION: 'dev',
    VAN_BLOG_SERVER_HOST: '127.0.0.1',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
serverProc.stdout.on('data', (d) => {
  logStream.write(d);
  process.stdout.write(`[server] ${d}`);
});
serverProc.stderr.on('data', (d) => {
  logStream.write(d);
  process.stderr.write(`[server:err] ${d}`);
});

// 3. Spawn real Next.js 14 standalone website
const websiteProc = spawn('node', ['./packages/website/server.js'], {
  cwd: websiteStandaloneDir,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(WEBSITE_PORT),
    HOSTNAME: '127.0.0.1',
    VAN_BLOG_SERVER_URL: `http://127.0.0.1:${SERVER_PORT}`,
    VAN_BLOG_VERSION: 'dev',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
websiteProc.stdout.on('data', (d) => process.stdout.write(`[website] ${d}`));
websiteProc.stderr.on('data', (d) => process.stderr.write(`[website:err] ${d}`));

function proxyRequest(req, res, targetPort, rewritePath) {
  const targetPath = rewritePath || req.url;
  const proxyReq = http.request(
    {
      hostname: '127.0.0.1',
      port: targetPort,
      path: targetPath,
      method: req.method,
      headers: { ...req.headers, host: `127.0.0.1:${GATEWAY_PORT}` },
    },
    (proxyRes) => {
      const headers = { ...proxyRes.headers };
      if ((req.url || '').startsWith('/api/admin')) {
        headers['cache-control'] = 'private, no-store, no-cache, must-revalidate';
        headers['cdn-cache-control'] = 'no-store';
      }
      res.writeHead(proxyRes.statusCode || 502, headers);
      proxyRes.pipe(res);
    },
  );
  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain' });
      res.end(`Upstream error: ${err.message}`);
    }
  });
  req.pipe(proxyReq);
}

function serveAdmin(req, res) {
  const urlPath = (req.url || '/admin').split('?')[0];
  let rel = urlPath.replace(/^\/admin\/?/, '');
  let filePath = path.join(adminDistDir, rel || 'index.html');
  if (rel.startsWith('assets/')) {
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    fs.createReadStream(filePath).pipe(res);
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(adminDistDir, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'private, no-store, no-cache, must-revalidate',
    'CDN-Cache-Control': 'no-store',
    Pragma: 'no-cache',
    Expires: '0',
  });
  fs.createReadStream(filePath).pipe(res);
}

// 4. Reverse proxy gateway matching Caddy production routing
const gateway = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/admin' || urlPath.startsWith('/admin/')) {
    return serveAdmin(req, res);
  }
  if (
    urlPath === '/robots.txt' ||
    urlPath === '/llms.txt' ||
    urlPath === '/llms-full.txt' ||
    urlPath === '/feed.json' ||
    (urlPath.startsWith('/post/') && urlPath.endsWith('.md')) ||
    (urlPath.startsWith('/post/') && String(req.headers.accept || '').includes('text/markdown'))
  ) {
    return proxyRequest(req, res, SERVER_PORT, urlPath);
  }
  if (urlPath === '/sitemap.xml') {
    return proxyRequest(req, res, SERVER_PORT, '/sitemap' + req.url);
  }
  if (urlPath === '/feed.xml' || urlPath === '/atom.xml') {
    return proxyRequest(req, res, SERVER_PORT, '/rss' + req.url);
  }
  if (
    urlPath.startsWith('/api/') &&
    !urlPath.startsWith('/api/revalidate')
  ) {
    return proxyRequest(req, res, SERVER_PORT);
  }
  if (
    urlPath === '/comment' ||
    urlPath.startsWith('/comment/') ||
    urlPath.startsWith('/static/') ||
    urlPath.startsWith('/rss/') ||
    urlPath.startsWith('/sitemap/') ||
    urlPath.startsWith('/c/') ||
    urlPath.startsWith('/swagger')
  ) {
    return proxyRequest(req, res, SERVER_PORT);
  }
  return proxyRequest(req, res, WEBSITE_PORT);
});

async function waitForPort(port, pathCheck = '/') {
  for (let i = 0; i < 120; i++) {
    try {
      const ok = await new Promise((resolve) => {
        const r = http.get({ hostname: '127.0.0.1', port, path: pathCheck, timeout: 1000 }, (res) => {
          res.resume();
          resolve(res.statusCode && res.statusCode < 500);
        });
        r.on('error', () => resolve(false));
        r.on('timeout', () => {
          r.destroy();
          resolve(false);
        });
      });
      if (ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for port ${port}`);
}

const cleanup = () => {
  try { serverProc.kill('SIGTERM'); } catch {}
  try { websiteProc.kill('SIGTERM'); } catch {}
  try { gateway.close(); } catch {}
  try { aiServer.close(); } catch {}
  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {}
};

process.on('SIGINT', () => { cleanup(); process.exit(0); });
process.on('SIGTERM', () => { cleanup(); process.exit(0); });

aiServer.listen(AI_MOCK_PORT, '127.0.0.1', () => {
  console.log(`[e2e] AI mock listening on 127.0.0.1:${AI_MOCK_PORT}`);
});

await waitForPort(SERVER_PORT, '/api/mcp');
await waitForPort(WEBSITE_PORT, '/');

gateway.listen(GATEWAY_PORT, '127.0.0.1', () => {
  console.log(`[e2e] VanBlog full-stack gateway ready on http://127.0.0.1:${GATEWAY_PORT} (sqlite: ${sqlitePath})`);
});
