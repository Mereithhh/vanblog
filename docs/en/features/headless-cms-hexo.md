---
title: Theme Engine v2, Headless CMS & Hexo Bridge
description: 6 structurally distinct storefront layout shells, .vbtheme.json import/export, official theme-dev Agent Skill, pure Headless CMS mode, and @vanblog/hexo-bridge.
---

# Theme Engine v2, Headless CMS & Hexo Bridge

VanBlog `v2.1.0` upgrades theming from CSS-only skinning to a **6-shell structural Theme Engine** and adds a turnkey **Headless CMS mode + Hexo Bridge** so you can use VanBlog purely as an AI-native CMS backend for any Hexo, Astro, or Next.js frontend.

## 1. Theme Engine v2: 6 Structurally Distinct Layout Shells

Every theme declares `manifest.layout.shell`, rendering its own structural storefront architecture while automatically inheriting native comments, encryption, WebMCP, GEO (`/llms.txt` / `.md` / JSON-LD), i18n, and plugin slots:

| Shell (`manifest.layout.shell`) | Structural Architecture | Built-in Themes |
| --- | --- | --- |
| `classic` | Traditional 2-column list + right `AuthorCard` (100% unchanged for legacy sites) | `default` |
| `studio` | Editorial top hero + dark visual featured card + 2-column crisp grid | `vanblog-v2` (new-site default), `nordic-calm` |
| `fluid` | Inspired by **Hexo Fluid**: full-bleed gradient hero + elevated paper sheet + alternating cover rows | `fluid-glass`, `midnight-ocean` |
| `next-rail` | Inspired by **Hexo NexT (Pisces/Gemini)**: dark left brand block + sticky author rail + centered reading stream | `next-scholar`, `editorial-serif` |
| `cactus` | Inspired by **Hexo Cactus**: single-column monospace hacker terminal log (`$ whoami && ls -la ./posts`) | `terminal-cyber`, `minimal-mono` |
| `bento` | Asymmetric Bento magazine grid: 2-col dark hero + right profile/category tiles + 3-col accent cards | `atelier-bento`, `swiss-brutalist` |

### `.vbtheme.json` Import & Export
In **Admin → Themes (`/admin/site/theme`)**:
- Export any installed theme as a portable `.vbtheme.json` (`GET /api/admin/theme/:themeId/export`).
- Import custom or community themes by pasting `.vbtheme.json` or providing a remote JSON URL (`POST /api/admin/theme/import`).

---

## 2. Official Theme Dev & Hexo Migration Skill (`skills/vanblog-theme-dev`)

Install both official VanBlog skills (`vanblog-ops` + `vanblog-theme-dev`) into Claude Code, Codex, Antigravity, or Cursor:

```bash
npx skills add Mereithhh/vanblog
```

Validate any `.vbtheme.json` offline (schema, shell, light/dark coverage, XSS hygiene, and i18n completeness):

```bash
node skills/vanblog-theme-dev/scripts/validate-theme.mjs ./my-theme.vbtheme.json
```

---

## 3. Pure Headless CMS Mode

Use VanBlog strictly for authoring (CodeMirror 6 ↔ TipTap AI editor), image hosting, MCP, and management while rendering the public site with Hexo, Astro, or Next.js:

- Toggle **Headless CMS Mode** in **Admin → Settings → Headless CMS & Hexo** (`/admin/site/setting?tab=cms`) or set `VAN_BLOG_CMS_ONLY=true`.
- Public CORS-enabled Content APIs (strictly excluding private/hidden posts and blocked categories):
  - `GET /api/public/cms/manifest` — site metadata, categories, tags, public article count, and last update timestamp.
  - `GET /api/public/cms/export` — full public articles with Markdown content + About page.
- Automatic **Rebuild Webhook** (`POST` with `X-VanBlog-Event: content.updated` and optional `X-VanBlog-Secret` / `Authorization: Bearer`) fired on every publish/update/delete, plus a one-click test button in Admin.

---

## 4. Official Hexo Bridge (`@vanblog/hexo-bridge`)

Zero-dependency Node.js CLI in `packages/hexo-bridge` that syncs VanBlog into standard Hexo `source/_posts/vb-*.md` files compatible with **Hexo Fluid, NexT, Butterfly, and Cactus**:

```bash
# Pull posts & about page into a Hexo workspace
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs pull \
  --vanblog https://your-vanblog.com \
  --hexo-dir ./my-hexo-blog

# Pull + run hexo generate
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs build \
  --vanblog https://your-vanblog.com \
  --hexo-dir ./my-hexo-blog

# Daemon: listen on POST /webhook for auto-rebuild and serve public/
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs serve \
  --vanblog https://your-vanblog.com \
  --hexo-dir ./my-hexo-blog \
  --port 4321 \
  --secret your-webhook-secret
```
