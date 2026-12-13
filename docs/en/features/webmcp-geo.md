# v2.0 Modern Studio, WebMCP & Full-Stack SEO / GEO

VanBlog v2.0 reimagines the self-hosted blog stack for the AI era—rewriting the Admin Panel on modern React 19, introducing a Dual-Mode AI-Native Editor, shipping native W3C WebMCP tools, and optimizing every page for both search engines and AI answer engines (GEO).

## 1. Zero Ant Design Pro: Modern Vite + React 19 Studio

- Completely removed Umi 3, React 17, Ant Design Pro 4, Monaco Editor, and `--openssl-legacy-provider`.
- Rebuilt from scratch with **Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + Radix UI + Lucide + Recharts + TanStack Table + cmdk (`⌘K`)**.
- Linear / Vercel minimalist aesthetic with Bento ecosystem status cards, Light/Dark/Auto theme, responsive mobile drawer, full `zh-CN` / `en` / `zh-TW` i18n, and zero-cache auto-reload.

## 2. AI-Native Dual-Mode Editor

- Seamless lossless switching between **Source Mode (CodeMirror 6)** and **Rich Block Mode (TipTap WYSIWYG)** preserving headings, GFM tables, task lists, fenced code languages, KaTeX math, Mermaid diagrams, and `<!-- more -->`.
- **Slash Commands (`/`)**, **Selection Floating Inline AI Bar + Line-by-Line Diff** (auto-saves a revision snapshot before applying), and a live **SEO & GEO Audit Sidebar**.

## 3. Native Browser WebMCP + Server MCP

Compatible with W3C/Chrome WebMCP (`document.modelContext || navigator.modelContext` + declarative `<form toolname="post_comment">`):

- **Storefront tools**: `search_posts`, `get_current_post_markdown`, `list_categories_and_tags`, `switch_site_locale`, `toggle_theme_mode`, `post_comment`.
- **Admin tools**: `create_or_update_draft`, `publish_article`, `moderate_pending_comments`, `switch_theme`, `toggle_plugin`, `trigger_backup`.

## 4. Full-Stack SEO & GEO

- Dynamic `/llms.txt` and `/llms-full.txt` (strictly excluding private/hidden posts).
- `/post/:slug.md` and `Accept: text/markdown` content negotiation with YAML front matter, `Link: rel="canonical"`, and `X-Robots-Tag: noindex`.
- SSR JSON-LD `@graph`: `WebSite` + `SearchAction`, `Person`, `BlogPosting`, `BreadcrumbList`, and automatic `FAQPage` extraction from `## FAQ` sections.
- Standard JSON Feed v1.1 at `/feed.json` and AI Crawler `robots.txt` presets (`allow_all` / `search_only` / `block_ai`).
