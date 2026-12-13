---
title: Theme Marketplace
icon: palette
order: 1
---

# 🎨 Official VanBlog Theme Marketplace

Maintained by **Mereith**. Every official theme ships with **Light & Dark modes**, **responsive mobile layout**, and **full i18n (`zh-CN` / `en` / `zh-TW`)**.

> - **Machine-Readable Registry JSON**: [`https://vanblog.mereith.com/marketplace/themes.json`](https://vanblog.mereith.com/marketplace/themes.json)
> - **How to Install**: Open **Admin → Themes → Theme Marketplace** to browse categories, preview palettes, and activate or install themes in one click.

## Official First-Party Themes (10)

| Theme | ID | Category | Design Inspiration | Highlights | Author |
| --- | --- | --- | --- | --- | --- |
| **VanBlog Default** | `default` | Classic | VanBlog Classic | 100% faithful to the classic minimalist VanBlog layout | Mereith |
| **Editorial Serif** | `editorial-serif` | Editorial | [open-design](https://github.com/nexu-io/open-design) Editorial / Claude | Warm paper canvas, literary serif typography, terracotta highlights | Mereith |
| **Minimal Mono** | `minimal-mono` | Minimal | [open-design](https://github.com/nexu-io/open-design) Minimal | Distraction-free monochrome minimalism with crisp hairline borders | Mereith |
| **Midnight Ocean** | `midnight-ocean` | Modern | Midnight Ocean | Deep navy night-first palette with sky-blue highlights & Tokyo Night code | Mereith |
| **Swiss Brutalist** | `swiss-brutalist` | Modern | [open-design](https://github.com/nexu-io/open-design) Brutalism & Swiss Grid | Crisp 2px ink borders, hard offset shadows, dot grid & vermilion accents | Mereith |
| **Atelier Bento** | `atelier-bento` | Modern | [open-design](https://github.com/nexu-io/open-design) Atelier Zero & Bento | Tactile 16px Bento cards, warm stone canvas & frosted sticky navbar | Mereith |
| **NexT Scholar** | `next-scholar` | Classic | Hexo NexT | Iconic 3px top accent bar, sharp academic cards & timeless hierarchy | Mereith |
| **Fluid Glass** | `fluid-glass` | Modern | Hexo Fluid | Translucent glassmorphism navbar, sky-indigo gradients & layered depth | Mereith |
| **Terminal Cyber** | `terminal-cyber` | Developer | [open-design](https://github.com/nexu-io/open-design) Hermes Terminal & Hexo Cactus | Monospace headings, `>` prompt prefixes & phosphor emerald highlights | Mereith |
| **Nordic Calm** | `nordic-calm` | Minimal | Nord Palette | Snow Storm & Frost by day, Polar Night by dark — ultra-comfortable reading | Mereith |

## Customizing Any Theme

Open **Admin → Themes → Customize** to fine-tune:
- Single-column centered reading layout (`centeredLayout`)
- Code block syntax theme (`default`, `github`, `atom-one-dark`, `tokyo-night`)
- Accent color (`--vanblog-accent`) and custom typography
- Theme-level CSS, `<head>` HTML, custom JavaScript, or an external custom frontend renderer URL

## Submit Your Theme

Open a PR to [Mereithhh/vanblog](https://github.com/Mereithhh/vanblog) adding your theme entry (with `manifest.i18n` covering `zh-CN`, `en`, and `zh-TW`) to `docs/.vuepress/public/marketplace/themes.json`. Once merged, it appears immediately in every VanBlog Admin's Theme Marketplace tab!
