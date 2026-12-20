---
title: Publishing and migration
description: Move Markdown with local images, share editing rights and organize posts.
---

## Move a collection of posts

Zip the Markdown files with their original folder structure. For example, `travel/sea.md` can use `![Beach](photos/beach.jpg)` when the picture lives at `travel/photos/beach.jpg`.

Choose [Import blog](/en/advanced/migrate) in Posts and select the ZIP. Check duplicate titles and missing images, then confirm the upload. Each post becomes a new draft. Review the cover, category, `<!-- more -->` marker and visibility, and set a fresh password for protected posts before publishing. Duplicate titles and conflicting slugs start unchecked.

For scheduled imports from public repositories, [set up GitHub sync](/en/features/editor#import-notes-and-edit-the-theme).

Import 1–200 posts at a time. Limits are 50 MB compressed, 100 MB expanded, 1,000 files and 15 MB per file. Supported images include JPG, PNG, GIF, WebP and AVIF. Export with images copies locally hosted pictures referenced in posts and covers. Remote URLs stay unchanged. Exports can contain protected text. Keep them private and make a [full backup](/en/guide/backup).

## Give a writer access

Add a collaborator in site settings. New writers can create, publish, edit and delete their own work. Select collaborators in a post or draft to grant access, including deletion. Clear a selection to revoke it. Display names do not grant access to old posts. Existing full-access accounts keep their rights until you change them to writers in settings. Collaborators must sign in again after a permission change.

## Help readers find posts

Create a category while editing or set its parent in data management. Sort manually, by name or newest first. Each category has its own visibility and password. Move children before deleting a parent.

Give posts the same series name and number the chapters in reading order. The end of a post links to adjacent chapters and suggests up to three related posts by category or tag. Fold individual sections of a long table of contents. Post settings also let you link to an author and turn off comments. Staleness notices use the last update when available.

Add `/series` and `/moment` to your menu to surface series and the latest 100 public notes. A note accepts up to 2,000 characters of plain text.

## Files and URLs

Administrators can upload MP4 videos and PDF, ZIP, DOCX or XLSX downloads up to 50 MB each. Local MP4 links play in posts. **Anyone with an attachment URL can open it**, including attachments in protected posts.

Enable a short URL on a custom file page, for example `/now`. Built-in routes are reserved. Paste the required contents into a non-reserved text file such as `/app-ads.txt` or a supported Google, Baidu or WeChat verification file. These files are served as plain text.

Preview `/feed.xml`, `/atom.xml` and `/sitemap.xml` in a browser. Feed readers can keep using the same addresses.

## Restore or deploy

Select restore during setup, create the administrator and sign in. Choose a VanBlog JSON backup and verify the site name and counts before confirming. Site settings will be replaced and the new account will stay in place. Manual and scheduled backups include notes. Copy `/app/static` separately, including `.attachments`. Check URLs and writer access after migration.

The single image still works. To build three separate containers, run `docker compose -f docker-compose/split.yml up -d --build` from the source root and open `http://localhost:8080/admin`. They share a network namespace and only the gateway publishes a port. Rebuild all three together. To roll back, back up data and rebuild the previous version with the same volumes. The [Kubernetes example](https://github.com/Mereithhh/vanblog/blob/master/docker-compose/split.k8s.yaml) uses one Pod and a persistent volume. Set image references and storage before deploying.
