import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { formatHexoMarkdown, sanitizeFileSlug, syncExportToHexoDir } from '../src/bridge.mjs';

test('formatHexoMarkdown emits Hexo Fluid/NexT/Butterfly compatible Front Matter', () => {
  const md = formatHexoMarkdown(
    {
      id: 42,
      pathname: 'hello-hexo',
      title: 'VanBlog Headless CMS + Hexo',
      category: 'Architecture',
      tags: ['VanBlog', 'Hexo'],
      cover: '/static/img/cover.webp',
      top: 1,
      createdAt: '2026-12-13T10:00:00.000Z',
      updatedAt: '2026-12-13T11:00:00.000Z',
      content: 'Intro\n\n<!-- more -->\n\n## Body',
    },
    { author: 'Mereith' },
  );
  assert.match(md, /title: "VanBlog Headless CMS \+ Hexo"/);
  assert.match(md, /abbrlink: "hello-hexo"/);
  assert.match(md, /categories:\n  - "Architecture"/);
  assert.match(md, /index_img: "\/static\/img\/cover\.webp"/);
  assert.match(md, /sticky: 1/);
  assert.match(md, /<!-- more -->/);
});

test('syncExportToHexoDir writes public posts, skips private posts, and prunes stale files', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-hexo-bridge-'));
  try {
    const postsDir = path.join(tmp, 'source', '_posts');
    fs.mkdirSync(postsDir, { recursive: true });
    fs.writeFileSync(path.join(postsDir, 'vb-deleted-old.md'), 'old');
    fs.writeFileSync(path.join(postsDir, 'manual-local.md'), 'keep me');

    const res = syncExportToHexoDir(
      {
        siteInfo: { siteName: 'Demo', author: 'Mereith', siteLanguage: 'zh-CN' },
        about: { content: '# About Me' },
        articles: [
          { id: 1, pathname: 'post-a', title: 'Public A', content: 'Hello A', tags: ['a'] },
          { id: 2, pathname: 'secret', title: 'Secret', content: 'No', private: true },
        ],
      },
      tmp,
    );

    assert.equal(res.written, 1);
    assert.equal(res.removed, 1);
    assert.equal(fs.existsSync(path.join(postsDir, 'vb-post-a.md')), true);
    assert.equal(fs.existsSync(path.join(postsDir, 'vb-secret.md')), false);
    assert.equal(fs.existsSync(path.join(postsDir, 'vb-deleted-old.md')), false);
    assert.equal(fs.existsSync(path.join(postsDir, 'manual-local.md')), true);
    assert.equal(fs.existsSync(path.join(tmp, 'source', 'about', 'index.md')), true);
    assert.equal(fs.existsSync(path.join(tmp, '_config.vanblog.yml')), true);
    assert.equal(sanitizeFileSlug({ id: 9, pathname: 'a/b:c?d' }), 'a-b-c-d');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
