---
title: Update VanBlog
description: Check for updates, install compatible versions and recover from a failed restart.
---

## Check before installing

Upgrading from v2.7.x or earlier to v2.8.0 requires a new Docker image because the server dependencies changed. Back up your data, then follow the installer or Docker instructions below. Existing comments stay in VanBlog.

Since v2.5.0 you can check for updates in the advanced section of Settings. Checking never installs anything. The public demo cannot install updates.

1. Save drafts and [back up your data](./backup.md).
2. If the dashboard offers an install button, select it when you are ready for a brief restart. VanBlog checks the source and integrity of the download before installing.
3. When the site returns, verify the running version and open a post. If a new Docker image is required, follow the instructions below.

The default download source works for most sites. If you enter a custom source, save it before checking again.

Starting with v2.6.0, administrators can open release notes or update settings from a notification. Dismissing the notice hides only that release in this browser.

## If the new version cannot start

After an update from the dashboard, VanBlog tries to restore the previous version if startup fails. When available, **Restore previous version** lets you do this manually. It restores the application only. It does not restore your database or uploads.

## Update the Docker image

Keep the existing mounts, database connection and settings. For Docker Compose, change any pinned image tag to the desired version, then run the following commands from the directory with your Compose file. Replace `vanblog` if you use a different service name.

```bash
docker compose pull vanblog
docker compose up -d vanblog
```

If you used the VanBlog management script for the original installation, run `./vanblog.sh update` instead. For deployments managed by an orchestrator, change the image in your deployment configuration. Set `VAN_BLOG_DISABLE_OTA=true` to disable updates from the dashboard.
