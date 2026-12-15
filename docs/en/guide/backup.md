---
title: Back up your blog
description: Save the database, uploads and deployment settings before moving or updating the site.
---

## Make a backup

- Export the site data from the backup section in Settings. A Markdown export of posts alone does not include the entire site.
- Copy your uploaded images separately. Local uploads live in the directory mounted at `/app/static`. If you use object storage, back up that bucket.
- Keep the deployment configuration, secrets and database backup in a private location. For SQLite, stop writes before copying the volume mounted at `/app/data`, including any journal files. For MongoDB, use your database backup tools.

## Check your backup

Restore to a separate test instance first. Open a few posts, view their images and check comments and settings before switching traffic. Keep the original data until you have verified the new site.

## Bring comments over from Waline

Back up the site first. In Comments, select **Import Waline JSON** and choose a Waline v1 export or an array of comments. Review the counts before confirming. Both SQLite and MongoDB support file imports. If your old Waline database shares the MongoDB server, VanBlog also checks it at startup. Use **Migrate from MongoDB** to retry.

VanBlog embeds Waline Core for posting and listing comments and keeps its own tables. Imports match old IDs, so use exports from one site. Existing comments are left untouched. Replies with missing parents, circular references or parents on other pages are skipped. Check a few threads and the moderation queue after importing. Markdown is rendered again with raw HTML escaped. Accounts, passwords and administrator privileges are excluded.
