---
title: 评论
icon: comments
order: 5
---

::: tip 🎉 v1.0.0 重大升级：100% 原生内置评论系统（取代外挂 Waline）

从 `v1.0.0` 起，VanBlog 已移除外部 Waline 子进程与 iframe，改为**服务端 100% 原生内置评论系统**：
- **功能 100% 还原并增强**：嵌套回复、XSS 严格消毒的 Markdown 渲染、表情选择器、**文章底部表情反应**（👍 ❤️ 😄 🎉 🤔 👀）、**按访客去重防刷赞**、**强制填写邮箱**、强制登录评论、先审后发、违禁词过滤、IP 频控、SMTP 邮件通知与 Webhook；
- **原生后台管理**：后台「站点管理 → 评论管理」改为原生 Ant Design 表格（告别 iframe 限制），支持统计筛选、博主直接回复、审核、置顶与删除；
- **无损自动迁移**：MongoDB 老用户升级 `v1.0.0` 后，首次启动会自动从历史 `waline` 库无损导入原有评论（也可在评论管理页点击「导入旧版 Waline 评论」手动补迁）。

:::

![前台快捷分享、表情反应与原生内置评论](../assets/v1/v1-comments.png)

![后台原生评论管理表格](../assets/v1/v1-admin-comment.png)

以下保留兼容配置与 SMTP 邮箱通知说明（原配置字段在 `v1.0.0` 中均完全兼容）：

VanBlog 原先内嵌了 [Waline 评论系统](https://waline.js.org/)，现由原生内置评论引擎接管，你不需要任何额外的配置或额外部署，开箱即用。

评论系统默认开启，在后台 `站点管理/系统设置/站点配置/高级设置` 中可以控制评论系统的开关。

## 管理后台与 GitHub 登录

后台「站点管理 / 评论管理」用 iframe 嵌入 Waline 管理页（站点根路径 `/ui/`）。

在这个内嵌页面里点击 GitHub 图标时，第三方 OAuth 会在 iframe 内部跳转到 GitHub。GitHub 拒绝被嵌入，浏览器会提示「拒绝访问」或无法连接（[#121](https://github.com/Mereithhh/vanblog/issues/121)）。

第三方 OAuth 登录（GitHub 等）必须在**顶层窗口**完成：点评论管理页右上角的「在新窗口打开」。它会新开标签打开 `/ui/`（`target="_blank"`、`rel="noopener"`），再在该页登录。

GitHub 登录还需要给内嵌 Waline 配置环境变量：

- `GITHUB_ID`：GitHub OAuth App 的 Client ID
- `GITHUB_SECRET`：GitHub OAuth App 的 Client Secret

可以写在后台 **站点管理 / 系统设置 / 评论设置** 的「自定义环境变量」（JSON 对象，保存后会重启内嵌 Waline）：

```json
{
  "GITHUB_ID": "your_client_id",
  "GITHUB_SECRET": "your_client_secret"
}
```

也可以写在运行 VanBlog 的环境里（例如 docker-compose 的 `environment`）。内嵌 Waline 进程会继承这些变量。说明见 [Waline 服务端环境变量](https://waline.js.org/reference/server/env.html)。GitHub OAuth App 的回调地址填站点上的 `/oauth/github`（VanBlog 已把 `/oauth` 反代到内嵌 Waline）。未配置这两个变量时，即使在新窗口打开，GitHub 登录也不会成功。

![评论系统开关](https://pic.mereith.com/img/4ab797b4096a953d9d27ebf6a4a2b0dc.clipboard-2022-08-25.png)

## 配置

您可以在后台 `站点管理/系统设置/评论设置` 中对评论的一些功能进行配置：

![评论设置](https://www.mereith.com/static/img/4b0725013bd8cd940995e383ba83e527.clipboard-2022-09-01.png)

### 强制登录后评论

开启「是否强制登录后评论」后：

- 访客必须先注册 / 登录 **Waline 评论账号** 才能发表评论（这不是后台管理员登录）。
- 未登录的匿名评论会被服务端拒绝，前台评论框也会隐藏匿名输入项。
- 保存后会立即把配置传给内嵌 Waline 并重启评论进程，无需再手动重启 VanBlog。

## 消息通知

内嵌的评论系统可以通过邮件或者 `webhook` 进行消息通知，具体来说：

- 当有新评论时会根据表单中的 `博主邮箱`，对博主进行通知。
- 当某人的评论被回复时，会通过这个人在评论时所写的邮箱进行通知。
- 通知时的站点名称和站点地址取自 `站点管理/系统设置/站点配置` 。

VanBlog **没有单独的邮件系统**。通知走的是内嵌 [Waline](https://waline.js.org/) 的 SMTP，全部在后台 `站点管理 / 系统设置 / 评论设置` 里改。

### 更换通知邮箱

整了自定义域名邮箱（如 `noreply@yourdomain.com`），或想把通知从 QQ 邮箱换成这个域名邮箱时，**不用另外部署**，还是改同一张表单：

1. 后台进入 **站点管理 / 系统设置 / 评论设置**。
2. 开启 **是否启用邮件通知**。
3. 填写邮箱服务商的 SMTP（不是博客域名）：
   - **SMTP 地址 (host)**：服务商 SMTP，例如 `smtp.exmail.qq.com`、`smtp.gmail.com`，或自定义域名邮箱后台给出的 `smtp.xxx.com`。
   - **SMTP 端口号**：常见 `465`（SSL）或 `587`（STARTTLS）。
   - **SMTP 用户名**：一般是完整邮箱，例如 `noreply@yourdomain.com`。
   - **SMTP 密码（授权码）**：多数不是登录密码，而是 SMTP **授权码 / 应用专用密码（App Password）**。需要先在邮箱后台开启 SMTP 再生成。
4. **博主邮箱（通知收件人）**：有新评论时发到这个地址。可以填自定义域名邮箱，也可以和发件地址不同（例如用域名邮箱发信、用常用邮箱收信）。
5. **发件人显示名称**：收件箱里显示的 From 名称，可填站点名。
6. **发件地址（From）**：填自定义域名邮箱。多数服务商要求它与 **SMTP 用户名** 一致，否则可能报 `501 Mail from address must be same as authorization user`。
7. 保存后会立刻把配置传给内嵌 Waline 并重启评论进程。若仍不发信，可再重启一次 VanBlog。

三种地址可以这样理解：

| 字段 | 作用 |
| --- | --- |
| SMTP 用户名 | 登录发信服务器的账号 |
| 发件地址（From） | 收件人看到的发件邮箱，自定义域名邮箱填这里 |
| 博主邮箱 | 站长自己收「有新评论」通知的收件箱 |

最简单的做法是三个都填同一个自定义域名邮箱。Waline 服务端对应的环境变量说明见 [评论通知](https://waline.js.org/guide/features/notification.html) 和 [服务端环境变量（邮件）](https://waline.js.org/reference/server/env.html)；VanBlog 会从本表单映射过去，一般不必自己设环境变量。

常见问题见 [如何更换评论系统通知邮箱](../faq/usage.md#如何更换评论系统通知邮箱)。

### 配置邮件消息通知

选择 `是否启用邮件通知` 后，会出现一些表单，必填项就是开启邮件消息通知所必需的。

和 `SMTP` 有关的四项需要您在自己的邮件服务商处获取。

::: details 例子

以 QQ 邮箱为例，进入后台的设置页面，可以找到下面的内容：

![QQ 邮箱](https://www.mereith.com/static/img/3a0157c13c7ed53b5f3a7c360f23c61c.clipboard-2022-09-01.png)

很多邮件服务商会**默认关闭 SMTP**，你需要先开启才行！

:::

点击官方的帮助文档，可以获取到相应的内容，填入即可。拿我来说，我就这样写的：

![](https://www.mereith.com/static/img/c55b4837910d893d4431543304ac0585.clipboard-2022-09-01.png)

> 参数说明（以QQ邮箱为例）：
>
> - **SMTP 地址(host)**：个人邮箱可使用 `smtp.qq.com` ，企业邮箱可使用 `smtp.exmail.qq.com`
> - **SMTP 端口号**：`465` 或 `587`
> - **SMTP 用户名**：发送邮件的邮箱地址，即你的QQ邮箱地址
> - **SMTP 密码（授权码）**：生成的授权码（需要在QQ邮箱设置中生成）
> - **发件人显示名称**：不重要，自定义即可
> - **发件地址（From）**：需要与 **SMTP 用户名** 一致，否则发送邮件时可能报错`501 Mail from address must be same as authorization user`。
>
> 附上QQ邮箱官方说明：[QQ邮箱 SMTP/IMAP服务](https://wx.mail.qq.com/list/readtemplate?name=app_intro.html#/agreement/authorizationCode)、[腾讯企业邮 常用邮件客户端软件设置](https://service.exmail.qq.com/cgi-bin/help?subtype=1&id=28&no=1000564)

当我（博主）收到评论时邮箱中会显示：

![](https://www.mereith.com/static/img/d57d80bd5c8a3459142066c039fc386c.clipboard-2022-09-01.png)

当某人的评论得到了回复，他的邮箱也会显示：

![](https://www.mereith.com/static/img/ac9a19cc271e76b0b09159884cb54e63.clipboard-2022-09-01.png)

::: tip 提示

如果配置好但邮件通知不生效的话，请检查一下密码是否正确，很多服务商需要申请独立授权码以用作 SMTP 密码。

如果还是不生效，可以尝试一下重启 VanBlog，可能会解决问题。

:::

### 配置 webhook 消息通知

VanBlog 内嵌的评论系统支持在有新评论时发送 `webhook`，配置好 `webhook` 接收地址后，会发送一条 `POST` 请求，具体包含以下请求体（JSON 格式）：

```json
{
  "type": "new_comment",
  "data": {
    "comment": {
      "link": "https://blog-dev.mereith.com",
      "mail": "504021770@qq.com",
      "nick": "mereithzxcaasd",
      "ua": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36",
      "url": "/",
      "comment": "评论测试",
      "ip": "::ffff:192.168.5.38",
      "insertedAt": "2022-09-01T05:52:26.233Z",
      "status": "approved",
      "objectId": "6310489b4e92ac0784a13669",
      "rawComment": "评论测试"
    }
  }
}
```

## 外部数据库 / Atlas

内嵌 Waline 与主站共用 `VAN_BLOG_DATABASE_URL`，评论数据写在 `VAN_BLOG_WALINE_DB`（默认 `waline`）。

- 默认 docker-compose 本地 Mongo 仍使用 `authSource=admin`。
- 如果你提供了完整连接串，Waline 会沿用其中的 `authSource`，不再写死 `admin`。
- MongoDB Atlas（`*.mongodb.net`）在 URL 未指定 `authSource` 时不会再追加 `authSource=admin`。需要时请把 `authSource` 写进连接串，和主库一样。

## 自定义环境变量

后台 `站点管理 / 系统设置 / 评论设置` 最下方的「自定义环境变量」是一个 JSON 对象，保存后会立刻重启内嵌 Waline。

两类键会分别生效：

- **服务端环境变量**（大写，见 [Waline Server 文档](https://waline.js.org/reference/server.html)）：例如 `IPQPS`（同一 IP 每分钟请求数，默认已是 `60`）。会作为字符串写入 Waline 进程环境变量。
- **客户端选项**（见 [Waline Client 文档](https://waline.js.org/reference/client/props.html)）：例如 `imageUploader: false` 会传给前台 `@waline/client`，用来关掉评论框图片上传。这一项以前只写进了服务端环境，前台看不到，所以会表现为「设置了但不生效」。

```json
{
  "imageUploader": false,
  "IPQPS": 60
}
```

注意：

- 布尔值请写 `false` / `true`，不要写成字符串 `"false"`（虽然现在会自动转换）。
- 可以带 `//` 行注释；必须是一个 JSON **对象**。
- `LOGIN` 仍由「是否强制登录后评论」开关控制，自定义变量里的 `LOGIN` 不会覆盖该开关。
- GitHub 登录的 `GITHUB_ID` / `GITHUB_SECRET` 也写在这里（或进程环境变量）。登录必须在顶层窗口完成，见 [管理后台与 GitHub 登录](#管理后台与-github-登录)。

## 原理

在后端的 server 中内嵌了控制 `waline.js` 启动停止的服务，后台页面中暂时使用 `iframe` 内嵌 Waline 管理页面，后续会考虑陆续替换成自己的评论实现。GitHub 等第三方登录不能留在这个 iframe 里（会被拒绝嵌入），请用页头「在新窗口打开」进入顶层的 `/ui/`。

![评论管理](https://pic.mereith.com/img/dd7792a91f5a3b945ee2b261b06f666a.clipboard-2022-08-25.png)

配置信息也会由后端的服务生成，传递给 `waline.js` 中，具体采用了 `node` 的 `child_process` 模块。

具体可以看 `packages/server/src/provider/waline/waline.provider.ts` 的代码。
