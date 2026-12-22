---
name: vanblog-theme-dev
description: Official VanBlog Theme Engine v2 development, Hexo/Hugo/screenshot theme migration, and Headless CMS + Hexo Bridge skill. Use when creating a custom VanBlog theme (.vbtheme.json), porting a Hexo theme (Fluid, NexT, Butterfly, Cactus, AnZhiYu) or blog design to VanBlog, validating theme contrast/i18n/slots, or running VanBlog in Headless CMS mode with @vanblog/hexo-bridge.
---

# VanBlog Theme Development & Migration Skill (`vanblog-theme-dev`)

VanBlog is a self-hosted AI-native blog. Keep public Markdown, article metadata and links to original posts intact when changing layouts.

Choose a layout, import a theme package and check how posts, protected content and comments look on desktop and mobile. If you already have a separate site, you can publish VanBlog posts to it instead.

## 1. Choose the Right Path

| User Goal | Recommended Path | Reference |
| --- | --- | --- |
| Customize the blog without running a separate frontend | **Native Theme Package (`.vbtheme.json`)** targeting Theme Engine v2's 9 structural shells (`classic`, `studio`, `fluid`, `next-rail`, `cactus`, `bento`, `academic`, `motion`, `gallery`) | `references/theme-spec-v2.md` + `references/hexo-migration-sop.md` |
| Keep an existing Hexo site and write posts in VanBlog | **Headless CMS Mode + `@vanblog/hexo-bridge`** | Section 4 below |

## 2. Native Theme Creation & Porting Workflow (6 Steps)

1. **Select the Structural Shell (`manifest.layout.shell`)**:
   - Pick the layout closest to the original theme:
     - `studio`: Single-column posts with an author sidebar (`vanblog-v2`). Older sites can still use `nordic-calm`.
     - `gallery`: Full-width public cover photos with a date index for every post, including unillustrated ones (`photo-journal`).
     - `motion`: Choose the interactive scene with `header`. Use `config.motion: false` for still scenes.
     - `fluid`: Legacy full-bleed atmospheric Hero Banner + elevated floating glass container + alternating left/right magazine cards (Hexo **Fluid** / **Butterfly**).
     - `next-rail`: Fixed left dark brand header + sticky author/stats rail (`260px`) + centered literary reading stream (Hexo **NexT Pisces** / **Editorial**).
     - `cactus`: Zero sidebar, monospace prompt intro + compact chronological `date · title · category` archive list (Hexo **Cactus** / **PaperMod**).
     - `bento`: 12-column homepage Bento Dashboard (spotlight lead + author KPI + category pills) + 3-column visual card wall (**AnZhiYu** / **Swiss Brutalist**).
     - `classic`: Classic VanBlog 2-column right-sidebar feed (`default`).
     - `academic`: Author profile, publications, projects and research notes (`research-folio`).
   - Set `manifest.layout.header` to select the navigation independently. See the header list in `references/theme-spec-v2.md`.
2. **Author the `.vbtheme.json` Package**:
   - Include `schemaVersion: 2`, `kind: "vanblog-theme-package"`, `themeId` (`[a-z0-9-_]`), `name`, `version`, `author`, `description`, `manifest` (`category`, `inspiration`, `layout`, `i18n` for `zh-CN` / `en` / `zh-TW`), `config`, and scoped `customCss` supporting BOTH `html:not(.dark) body` (Light) and `html.dark` (Dark).
   - Follow `references/theme-spec-v2.md` for guaranteed selectors, contrast floor (≥ 4.5:1), and zero interference with native comments (`#waline`), search (`⌘K`), encrypt unlock, or plugin slots.
3. **Validate Before Installing**:
   ```bash
   node skills/vanblog-theme-dev/scripts/validate-theme.mjs path/to/my-theme.vbtheme.json
   ```
4. **Install into VanBlog (API or Admin UI)**:
   - Admin UI: **Themes → 导入主题包 (Import Theme Package)** → paste JSON or remote URL → Activate.
   - API / MCP: `POST /api/admin/theme/import` with `{ "package": <json>, "overwrite": true }`, then `POST /api/admin/theme/<themeId>/activate`.
5. **Visual QA in Real Headless Browser**:
   - Capture Light Desktop (`1280×800`), Dark Desktop (`1280×800`), and Mobile (`390×844`).
   - Verify 0 horizontal overflow, 0 `pageerrors`, intact `#waline` comment form, intact `[data-vanblog-locale-switcher]`, and readable code blocks.
6. **Optional Marketplace PR**:
   - Submit theme package + Light/Dark WebP captures (`1120×700`) to `Mereithhh/vanblog`.

## 3. Porting a Hexo Theme (Quick Checklist)

See `references/hexo-migration-sop.md` for the full Hexo → VanBlog mapping table. Core rules:
- Map Hexo `_config.<theme>.yml` colors, banner gradients, typography, and sidebar orientation to `manifest.layout` + `customCss`.
- Drop legacy Hexo third-party CDN scripts (jQuery, unmaintained Valine/Gitalk, busuanzi) — VanBlog provides native comments, visitor analytics, KaTeX, Mermaid, and Lightbox out of the box.
- Always provide `zh-CN`, `en`, and `zh-TW` entries in `manifest.i18n`.

## 4. Headless CMS Mode + Hexo Bridge (`@vanblog/hexo-bridge`)

When the user wants to use VanBlog purely as a Headless CMS to drive an external Hexo (or Astro/Next.js) site:

1. Enable Headless CMS Mode in **Admin → Settings → Headless CMS & Hexo** (or set env `VAN_BLOG_CMS_ONLY=true`).
2. Configure **CORS Origins** (your frontend domain) and **Rebuild Webhook URL + Secret** (`http://hexo-bridge:4321/webhook`).
3. Pull and build Hexo from VanBlog's public export endpoint (`/api/public/cms/export`):
   ```bash
   # Pull public posts into Hexo source/_posts/ (excludes private/hidden posts)
   node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs pull \
     --url https://your-vanblog.com \
     --out ./my-hexo-site

   # Or run webhook listener + automatic `hexo generate` + static file serving
   node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs serve \
     --url https://your-vanblog.com \
     --out ./my-hexo-site \
     --port 4321 \
     --secret YOUR_WEBHOOK_SECRET
   ```
4. Headless CMS Public Endpoints (CORS-enabled, strictly excluding private/hidden posts):
   - `GET /api/public/cms/manifest` — site metadata, counts, categories, tags, endpoint map
   - `GET /api/public/cms/export` — full site + public Markdown articles bundle
   - `GET /post/:slug.md` & `Accept: text/markdown` — single article with YAML Front Matter
   - `GET /llms.txt`, `GET /llms-full.txt`, `GET /feed.json`
