# VanBlog Theme Engine v2 Specification

## 1. `.vbtheme.json` Schema (v2)

```json
{
  "schemaVersion": 2,
  "kind": "vanblog-theme-package",
  "themeId": "my-custom-fluid",
  "name": "My Fluid Theme",
  "version": "1.0.0",
  "author": "YourName",
  "description": "Concise theme summary.",
  "manifest": {
    "category": "modern",
    "inspiration": "Hexo Fluid",
    "tags": ["hero", "glass", "i18n"],
    "supportsDark": true,
    "layout": {
      "shell": "fluid",
      "header": "glass",
      "heroGradient": "linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #0284c7 100%)",
      "cardColumns": 2
    },
    "i18n": {
      "zh-CN": { "name": "中文名称", "description": "中文简介" },
      "en": { "name": "English Name", "description": "English description" },
      "zh-TW": { "name": "繁體名稱", "description": "繁體簡介" }
    }
  },
  "config": {
    "accentColor": "#0284c7",
    "codeTheme": "tokyo-night",
    "fontFamily": ""
  },
  "customCss": "/* Scoped Light (html:not(.dark) body) & Dark (html.dark) styles */",
  "customHead": "",
  "customScript": ""
}
```

## 2. Structural Shells (`manifest.layout.shell`)

| `shell` | Homepage Architecture | Supported Layout Options |
| --- | --- | --- |
| `classic` | Classic 2-col feed + right `AuthorCard` | `cardColumns: 1` |
| `studio` | Studio header with a single feed and author sidebar, or a featured lead and two-column grid | `header: "studio", cardColumns: 1, authorSidebar: true` for the feed, `cardColumns: 2` for the grid |
| `fluid` | Full-bleed hero banner + overlapping elevated container + alternating L/R magazine cards | `heroGradient`, `heroDarkGradient`, `cardColumns: 2` |
| `next-rail` | Sticky left `260px` dark brand header & author rail + centered literary reading stream | `railBg` (CSS color) |
| `cactus` | Zero sidebar, compact intro + dense chronological `date · title · category` list | `terminalPrompt: true \| false` |
| `bento` | 12-col homepage Bento dashboard (spotlight lead + KPI + topics) + 3-col visual card wall | `brutalist: true \| false`, `cardColumns: 3` |
| `gallery` | Full-width cover strip and dated article index | `header: "gallery"`. Public covers only. Posts without covers still appear in the index. |
| `motion` | Numbered posts with an interactive illustration selected by `header` | `harbor`, `arc`, `vinyl`, `orbit`, `metro`, `letters`. Use `config.motion: false` to disable animation. |
| `academic` | Author profile and category-based groups on each page | Theme config keys `affiliation`, `cvUrl`, `scholarUrl`, `publications`, `projects` |

The optional `manifest.layout.header` selects navigation independently of the home layout. Supported values are `classic`, `studio`, `folio`, `line`, `tide`, `poster`, `workshop`, `sidebar`, `glass`, `terminal`, `glacier`, `academic`, `gallery`, `harbor`, `arc`, `vinyl`, `orbit`, `metro` and `letters`. The motion shell uses one of its six matching headers and defaults to `harbor`. The academic and gallery shells default to their respective names. Other shells default to `classic`. Inspect `#nav[data-header]` on both the home and article pages.

## 3. Guaranteed DOM Hooks & Selectors

- `<main data-vanblog-theme="<themeId>" data-vanblog-shell="<shell>" class="vanblog-main-grid">`
- `<div data-theme-shell="<shell>">` — homepage shell root
- `.post-card` — article cards on homepage and article detail container
- `.markdown-body` — article Markdown body
- `#waline` — native built-in comment widget (never `display: none` or strip contrast!)
- `[data-vanblog-locale-switcher]` — storefront locale switcher (`zh-CN` / `en` / `zh-TW`)
- `html:not(.dark) body` — Light mode selector; `html.dark` — Dark mode selector

## 4. Non-Negotiable Quality Guards

- Both Light and Dark modes MUST maintain ≥ 4.5:1 text contrast.
- Never hide or break `#waline`, `header`, search modal, or encrypt unlock form.
- Never embed `<script>` tags inside `customCss` or inject unverified third-party tracking scripts.
- Verify 0 horizontal overflow on both `1280×800` desktop and `390×844` mobile viewports.
