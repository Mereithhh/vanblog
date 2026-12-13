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
  "customCss": "/* Scoped Light (body:not(.dark)) & Dark (html.dark) styles */",
  "customHead": "",
  "customScript": ""
}
```

## 2. Structural Shells (`manifest.layout.shell`)

| `shell` | Homepage Architecture | Supported Layout Options |
| --- | --- | --- |
| `classic` | Classic 2-col feed + right `AuthorCard` | `cardColumns: 1` |
| `studio` | Editorial masthead + featured asymmetric lead post + 2-col hairline grid | `cardColumns: 2` |
| `fluid` | Full-bleed hero banner + overlapping elevated container + alternating L/R magazine cards | `heroGradient`, `heroDarkGradient`, `cardColumns: 2` |
| `next-rail` | Sticky left `260px` dark brand header & author rail + centered literary reading stream | `railBg` (CSS color) |
| `cactus` | Zero sidebar, compact intro + dense chronological `date · title · category` list | `terminalPrompt: true \| false` |
| `bento` | 12-col homepage Bento dashboard (spotlight lead + KPI + topics) + 3-col visual card wall | `brutalist: true \| false`, `cardColumns: 3` |

## 3. Guaranteed DOM Hooks & Selectors

- `<main data-vanblog-theme="<themeId>" data-vanblog-shell="<shell>" class="vanblog-main-grid">`
- `<div data-theme-shell="<shell>">` — homepage shell root
- `.post-card` — article cards on homepage and article detail container
- `.markdown-body` — article Markdown body
- `#waline` — native built-in comment widget (never `display: none` or strip contrast!)
- `[data-vanblog-locale-switcher]` — storefront locale switcher (`zh-CN` / `en` / `zh-TW`)
- `body:not(.dark)` — Light mode selector; `html.dark` — Dark mode selector

## 4. Non-Negotiable Quality Guards

- Both Light and Dark modes MUST maintain ≥ 4.5:1 text contrast.
- Never hide or break `#waline`, `header`, search modal, or encrypt unlock form.
- Never embed `<script>` tags inside `customCss` or inject unverified third-party tracking scripts.
- Verify 0 horizontal overflow on both `1280×800` desktop and `390×844` mobile viewports.
