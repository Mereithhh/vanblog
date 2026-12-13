#!/usr/bin/env node
import path from 'node:path';
import { pullFromVanBlog, runHexoGenerate, startBridgeServer } from '../src/bridge.mjs';

function parseArgs(argv) {
  const cmd = argv[0] || 'help';
  const opts = {};
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      opts[k] = v;
    }
  }
  return { cmd, opts };
}

async function main() {
  const { cmd, opts } = parseArgs(process.argv.slice(2));
  const url = opts.url || process.env.VANBLOG_URL || '';
  const out = path.resolve(opts.out || process.env.HEXO_DIR || './hexo-site');

  if (cmd === 'help' || !url) {
    console.log(`@vanblog/hexo-bridge — Drive any Hexo theme using VanBlog as a Headless CMS

Usage:
  vanblog-hexo-bridge pull  --url https://your-blog.com --out ./my-hexo
  vanblog-hexo-bridge build --url https://your-blog.com --out ./my-hexo
  vanblog-hexo-bridge serve --url https://your-blog.com --out ./my-hexo [--port 4321] [--secret xxx]
`);
    process.exit(cmd === 'help' ? 0 : 1);
  }

  if (cmd === 'pull') {
    const stats = await pullFromVanBlog({ url, out });
    console.log(`Synced ${stats.written} articles (removed ${stats.removed} stale) -> ${stats.postsDir}`);
  } else if (cmd === 'build') {
    const stats = await pullFromVanBlog({ url, out });
    console.log(`Synced ${stats.written} articles -> running hexo generate...`);
    await runHexoGenerate(out);
    console.log('Hexo static build finished.');
  } else if (cmd === 'serve') {
    startBridgeServer({
      url,
      out,
      port: Number(opts.port) || 4321,
      secret: opts.secret || process.env.VANBLOG_WEBHOOK_SECRET || '',
      skipBuild: opts['skip-build'] === 'true',
    });
  } else {
    console.error(`Unknown command: ${cmd}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
