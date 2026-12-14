# VanBlog development

## Product direction

VanBlog is an **AI-Native Blog** (AI 时代的新博客). It is open source and self-hosted. The built-in VanBlog Agent can act on blog content and settings. The editor, the published reading experience and the ability to use your own model or frontend all matter.

Keep that positioning unless the owner explicitly changes it. Requests for simpler language, a release announcement or an editor refresh change the examples and wording. They do not change the product category.

- Start with work an author can do. Show an edit with a comparison, a question about older posts and an action such as saving a follow-up draft. Introduce MCP by showing an external client turning a code change into a draft. Show how readers and AI tools access public articles.
- When changing a writing or management workflow, check the corresponding editor, agent tools, permission boundaries and reader output. Keep manual writing and publishing usable without a model. Preserve existing themes and article syntax. Do not overwrite an author's site description with VanBlog marketing.
- Distinguish selected text in the editor from a saved post the agent can read. The built-in agent asks before changes by default. External API clients need their own approval controls. Explain what gets sent to a model. The public demo restricts writes and live AI calls.
- Use plain language in both languages. Write “在后台检查更新，安装时博客会短暂重启” for the author. Keep protocol names and verification details in the technical guide. Never promise search ranking, guaranteed citations or uninterrupted upgrades.

## Before merging or releasing

1. Start with [docs/positioning.json](docs/positioning.json) for the homepage, GitHub About and Docker Hub summary. Check the English and Chinese READMEs, docs, share previews, `llms.txt`, [Docker Hub overview](DOCKERHUB.md), dashboard About (Simplified Chinese, Traditional Chinese and English), [demo About and welcome post](docs/demo/welcome.md), guides and distributed skills. Release notes should describe what actually changed.
2. Run `pnpm check:positioning`. For site changes, build with `pnpm docs:build`, then run `pnpm test:e2e 10-docs.spec.ts`. Review narrow and wide layouts in both languages. Keep AI workflows visible before infrastructure details.
3. Product tags (`v*`) must match the root package version. Website tags (`doc-*`) are independent. Keep published packages and tags intact. A copy-only docs release should not trigger an application update.
4. After an authorized publication, run `pnpm check:positioning --live` to compare public descriptions, the bilingual site and the latest release with the repository. Check examples against the actual editor. Never change an author's personal posts as part of a product copy update.
