---
title: Theme Engine v2, Headless CMS & Hexo Bridge
description: 15 headers and 7 home layouts, .vbtheme.json import/export, official theme-dev Agent Skill, pure Headless CMS mode, and @vanblog/hexo-bridge.
---

# Theme Engine v2, Headless CMS & Hexo Bridge

## 1. Choose a layout and a header

New installations include 15 themes. Choose one in **Admin → Themes**. New sites start with Studio. Upgrades keep the active theme and any edited CSS. In a theme package, `manifest.layout.shell` sets the home layout and `manifest.layout.header` controls the navigation on home and article pages.

| Home layout | Built-in themes and their headers |
| --- | --- |
| `studio` | vanblog-v2 (`studio`) |
| `motion` | paper-harbor (`harbor`), film-arc (`arc`), vinyl-room (`vinyl`), star-atlas (`orbit`), pixel-transit (`metro`), airmail (`letters`) |
| `next-rail` | next-scholar (`sidebar`), editorial-serif (`folio`) |
| `cactus` | terminal-cyber (`terminal`), minimal-mono (`line`) |
| `bento` | atelier-bento (`workshop`), swiss-brutalist (`poster`) |
| `gallery` | photo-journal (`gallery`) |
| `academic` | research-folio (`academic`) |

Existing sites retain support for the `classic` and `fluid` layouts and the `glacier`, `glass` and `tide` headers.

### Motion themes

The `motion` layout uses the header to choose the scene. Set `config.motion` to `false` to disable animations while keeping post selection. The reader’s reduced motion preference always applies.

### Research Folio

Select **Research Folio** and edit its settings to add an affiliation, a CV link and a research profile. The profile uses your existing author name, avatar and biography. Set the publication and project fields to comma-separated category names. For example, enter `Papers,Proceedings` to group both under Publications. Each page groups matching posts first, then lists remaining posts under Research Notes. Empty sections are hidden. The theme keeps your posts, URLs and pagination intact.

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
