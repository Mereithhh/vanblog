---
title: Write and preview a post
description: Format Markdown or use the toolbar. Preview your work, compare AI edits and restore a draft.
---

## Start without an API key

Choose **Start with an outline** on the dashboard. Pick a tutorial, retrospective or journal entry and write in the editor. The outline stays in your browser until you save or publish. **Writing assistant → Local tools** checks Markdown headings, empty links and missing image descriptions without contacting a model. It does not test whether websites are online.

To use a chat app you already have, select a paragraph, choose a task and review the prompt before copying it. Only the selected text and instructions are copied. With no selection, the prompt includes the full post. Remove private information before sharing it. Paste the revision back, compare the changes and decide whether to apply them. Save when ready.

## Write your draft

Open a draft or post. In source mode you can type Markdown and see the result beside it. Rich text mode lets you format the post directly. Use source mode for custom HTML or complex Markdown. Check the preview before publishing.

Type `/` to insert a table, code block, formula or diagram.

## Revise with AI

[Connect a model](/en/features/ai-mcp), select a paragraph and ask AI to shorten or translate it. Compare the two versions, then replace the selection or append the edit. A generated summary can go above the `more` divider. Save your changes after applying them.

The selection can include text you just typed. To discuss the full post with VanBlog Agent, save it first and press `⌘J` or `Ctrl+J`.

## Format and preview your post

![The editor with a live preview](/assets/v2/admin-editor-light.webp)

Select text to format it in place. In source mode, use Ctrl+B, Ctrl+I and Ctrl+K for bold, italics and links. On macOS use ⌘ instead of Ctrl. Use the outline in the footer to jump between headings. Split preview scrolls with the source until you turn off **Sync scroll**. On phones, switch between editing and preview and use the arrow to expand the toolbar.

Use **more** to insert or reposition the excerpt divider. Select text, open **Callout** and choose a style to wrap it in a titled block. To add an image, paste it, drop it into the editor or use **Paste image**. Hover over a picture in the preview or rich text editor to copy its pixels, Markdown or URL. On touch screens, tap the picture. If an external image host blocks copying, use the URL instead.

**Saved locally** means the server has not received the edits. Reopen the post in the same browser to review the local copy. Restoring it loads the text into the editor. Press Ctrl+S or ⌘S to save it to the server. Password-protected posts keep edits in the current tab only. Restoring a historical revision updates the server after confirmation.

Open **Writing tools** to import a Markdown body, export the post or review shortcuts. The homepage uses the opening text unless you add a `<!-- more -->` divider. Before publishing, review visibility, password, cover and path. An unlisted post does not require a password unless password protection is enabled.

A caption appears below a standalone image with a title, such as `![River](/static/img/river.webp "Before sunrise")`. An image in a link still opens the link. Readers can enlarge photos and copy images or links. A remote image host may block copying the picture itself.

To send feedback, select Feedback in the sidebar or editor. Review the public issue before submitting it. Remove private drafts, credentials and sensitive screenshots.

![The published post with a table of contents](/assets/v2/article-reader-light.webp)

## Long posts and attachments

Split preview pauses at 50,000 characters. Choose Split to resume after a short typing pause, or open Preview to read the full document. Saving always uses the full text.

Administrators can upload MP4, PDF, ZIP, DOCX and XLSX files up to 50 MB in the editor or media library. MP4 plays inline. Other files download. Anyone with the URL can access the local file, including attachments in protected posts.

## Import notes and edit the theme

In Articles, choose **Sync GitHub notes**. Enter a trusted public repository, branch, folder and category. Sync now or enable hourly checks. Each run creates up to 25 drafts from new or changed Markdown files. Choose a folder with 1–500 files up to 1 MB each. Relative images point to that commit on GitHub. Existing drafts and published posts stay intact. Use ZIP import to store images locally.

In Themes, choose **Configure**. Preview the body font, size, line height and accent in light, dark or mobile views. Reset typography preserves custom code and widgets. Save the active theme to publish. The desktop sidebar can show recent posts, comments and a text link. An optional sponsored link with an image can appear there or below the article. Custom pages support non-reserved root text files such as `/app-ads.txt`.
