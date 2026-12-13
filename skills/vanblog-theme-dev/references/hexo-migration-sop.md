# Hexo / Hugo / Screenshot → VanBlog Native Theme Migration SOP

## 1. Hexo Theme → VanBlog Shell Mapping

| Popular Hexo Theme | Recommended VanBlog `shell` | Key Visual Tokens to Port |
| --- | --- | --- |
| **Hexo Fluid** / **Butterfly** / **Volantis** | `fluid` | `heroGradient` / cover banner, floating card radius, alternating cover split |
| **Hexo NexT (Pisces / Gemini / Muse)** | `next-rail` | `railBg` dark brand header (`#18181b` / `#222`), serif/sans reading body, dashed separators |
| **Hexo Cactus** / **Hugo PaperMod** / **Astro Bear** | `cactus` | `terminalPrompt: true/false`, monospace dates, zero-card hairline archive list |
| **AnZhiYu** / **Solitude** / **Bento Portfolio** | `bento` | `brutalist: false`, rounded-2xl Bento tiles, dark spotlight featured card |
| **Linear / Vercel / Editorial Blog** | `studio` | Clean masthead, hairline 1px borders, 2-col card grid |

## 2. Step-by-Step Porting Playbook

1. **Inspect Source Theme**:
   - Read the Hexo theme's `_config.yml`, `source/css/_variables.*` (Stylus/SCSS), and `layout/index.*`.
   - Extract exact color palette (Light + Dark), typography stack, border radius, shadow strategy, and hero banner style.
2. **Strip Hexo Legacy Bloat**:
   - Do **NOT** port Valine/Gitalk/Disqus, jQuery, busuanzi counters, or dead CDN links (`cdn.jsdelivr.net` legacy bundles). VanBlog natively handles comments, view counts, search, KaTeX, Mermaid, and SEO JSON-LD.
3. **Generate `.vbtheme.json`**:
   - Map layout structure to `manifest.layout.shell` + layout options.
   - Write crisp `customCss` scoping Light rules under `body:not(.dark)` and Dark rules under `html.dark`.
   - Add `zh-CN`, `en`, and `zh-TW` names/descriptions in `manifest.i18n`.
4. **Validate & Test**:
   - Run `node skills/vanblog-theme-dev/scripts/validate-theme.mjs my-theme.vbtheme.json`.
   - Import via `POST /api/admin/theme/import` and activate via `POST /api/admin/theme/<themeId>/activate`.
   - Capture Light/Dark desktop (`1280×800`) + mobile (`390×844`) Playwright screenshots and verify 0 `pageerrors` and 0 horizontal overflow.
