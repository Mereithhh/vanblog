---
title: 升级常见问题
icon: cloud-arrow-up
order: 3
---

## 一键脚本更新显示成功但仍是旧版本

先在「系统设置」里核对当前版本，再确认你更新的是管理脚本还是博客程序。`./vanblog.sh update_script` 只更新脚本。要更新博客，请先[备份数据](/guide/backup)，再使用 `./vanblog.sh update` 或脚本菜单的第 6 项。

如果版本号没有变化，请检查镜像标签是否固定在旧版，以及当前下载线路是否已经提供目标镜像。可参考 [#421](https://github.com/Mereithhh/vanblog/issues/421) 和 [#404](https://github.com/Mereithhh/vanblog/issues/404)。

## 如何回滚

通过后台安装的版本，如果更新页面有「恢复上一版」，请保存手头的工作再操作。博客会短暂重启。恢复程序版本不会还原文章或数据库。

用 Docker Compose 更新过镜像时，先核对原来的版本号和备份，确认旧版能读取现有数据。把配置文件中的镜像标签改回原版本，保留数据库连接、端口和挂载目录。在配置文件所在目录运行以下命令，服务名以 `vanblog` 为例。

```bash
docker compose pull vanblog
docker compose up -d vanblog
docker compose logs --tail 100 vanblog
```

不要删除数据卷。启动后检查版本号，打开几篇文章，确认图片和评论正常。

## Docker 镜像拉取慢

请检查服务器能否访问镜像仓库，核对下载线路和所选版本，也可以稍后重试。

## 升级后访问文章地址时出现 404 错误

先等博客完成启动，再从首页点进文章。如果首页也打不开，请查看容器日志。如果只有某篇文章打不开，检查它的发布状态和自定义路径。

## 升级后后台报错或持续加载

先强制刷新页面。如果仍加载旧版，检查反向代理有没有缓存后台页面和接口，详见[反向代理配置](/reference/reverse-proxy)。

## 容器无限重启

保留数据卷，查看日志中第一条启动错误。需要反馈时，请附上升级前后的版本号、部署方式和去掉密码、密钥等隐私信息的错误片段。[报告问题](https://github.com/Mereithhh/vanblog/issues/new?template=bug-report.yml)
