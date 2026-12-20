---
title: 用 VanBlog Agent 写作和管理博客
description: 在 VanBlog 里对照 AI 改稿，找出热门旧文，把续篇提纲存为草稿。了解助手何时需要确认，怎样接入自己的 AI 工具。
icon: robot
order: 1
---

VanBlog 是一个可以自己部署的 **AI-Native Blog**。在编辑器里，你可以直接让 AI 修改选中的文字。打开内置的 VanBlog Agent，还能让它查询博客里的文章、访问统计和评论，并把讨论结果存为草稿。

## 还没配置模型？

打开 VanBlog Agent，选一个提纲开始写，或继续编辑已有草稿。编辑器支持本地检查，也能[对比从聊天工具带回的修改稿](/features/editor)。需要直接对话、查旧文和管理博客时，再按下面的步骤连接模型。

### 从一个主题开始

安装完成后点「写第一篇文章」，输入主题，点「用 AI 生成提纲」。只有点击后才会发送主题。你可以编辑提纲再采用，或直接选下方的本地模板。采用后，主题会填入空白标题。选中一段文字即可润色，发布前还可以生成摘要、检查并添加推荐标签。每一步都由你确认。

### 用 VanBlog AI 改一段文字

没有为任务连接自己的模型时，可以在编辑器里选择 VanBlog AI。选中一段文字，选择润色、翻译或写摘要，再点「发送选段」。没有选中文字时，按钮会提示「发送全文」。先对比修改稿，满意再替换。演示站不调用模型。

使用官方服务时，点击发送后，博客服务器会把对应的文字、任务、域名和实例公钥交给网关，由 OpenRouter 上的 DeepSeek Flash 处理。试运行网关保留 30 天的调用记录，包括经过处理的站点和网段标识、用量、耗时、结果状态和是否采纳，默认不保存正文或回复。每次发送前，你可选择允许网关加密保存本次请求和整篇正文（包括未保存内容），供运营人员排查问题，最多保留 7 天。即使选择留存全文，选段改稿时也只有选段会交给模型。每站每天最多 10 次，另有共享预算，新加坡时间零点重置。额度用完仍可复制指令或使用自己的模型。

官方服务需要公网 HTTPS 站点，默认连接 `https://vanblog-ai.mereith.com`，点击发送前不会请求模型。首次发送时才生成站点密钥。请允许公网访问 `/api/public/community-ai/key`。站长可在服务端设置 `VANBLOG_COMMUNITY_AI_URL=off` 并重启关闭此功能，也可以填入可信的兼容网关 HTTPS 地址。设置自定义服务后，发送前会显示目标地址。模型、额度和数据保留规则由该服务决定，官方的留存选项不适用。

## 试着从一篇热门文章写起

1. 打开「VanBlog Agent」，问「阅读量最高的三篇文章是哪几篇？列出标题和链接」。
2. 选中其中一篇，接着问「读一下第二篇，找出文中提到了但没展开的三个问题」。
3. 挑一个问题，说「用第一个问题当标题，写一份提纲，存为草稿，先不要发布」。确认它准备保存的内容，再打开草稿补上你自己的经历。

## 第一次使用

1. 在「系统设置 → AI 助手 & MCP」里点一个模型。VanBlog 会填好接口地址和模型名称。也可以手动填写兼容 OpenAI 的接口。
2. 点「获取密钥」，把服务商提供的 API Key 填回来。切换到其他服务时要重新填。公开演示站只能预览，请勿输入密钥。
3. 离开密钥输入框后，后台会尝试获取可选模型。搜索并点选模型，或点「刷新模型列表」。服务商不提供列表时，仍可手填模型名。
4. 点「测试连接」。后台先请求一条文字回复，再让模型调用一个测试工具。最多两次模型请求，可能收费。测试不读取文章，也不会操作博客。如果文字正常而工具未通过，可以先用这个模型改稿。
5. 打开开关并点「保存」。改稿时，选中的文字或整篇文章会发给所选服务。助手也会把工具返回的结果交给模型处理。

### 不同任务用不同模型

原来的连接会保留为默认模型。点「添加模型」可以单独填写地址、密钥和备注名。切换上方下拉框只会切换正在编辑的配置。保存前，给各项任务选好模型。例如，把润色、精简和翻译交给免费的 GLM，把扩写和自定义指令交给 DeepSeek。标题、摘要和标签共用一项，博客助手单独选择支持工具调用的模型。

没有指定的任务继续用默认模型。移除一个模型并保存后，相关任务也会恢复默认。如果在等待审批时更换了助手模型、接口或密钥，需要重新发起任务。

### 先免费试试

- **智谱 GLM-4.7-Flash**。适合先试改稿和写摘要。用[智谱密钥](https://bigmodel.cn/usercenter/proj-mgmt/apikey)，模型名是 `glm-4.7-flash`。目前输入和输出免费，同时能发多少请求取决于账号。注意名字末尾带 X 的 FlashX 单独收费。[查看价格](https://docs.bigmodel.cn/cn/guide/start/pricing)
- **OpenRouter Free**。申请 [OpenRouter 密钥](https://openrouter.ai/settings/keys)，选择 `openrouter/free`。每次请求都会从可用的免费模型里挑一个，回复速度和质量可能变化。请求次数有限，一次助手对话可能用掉多次请求。[了解免费模型](https://openrouter.ai/openrouter/free)
- **本地 Ollama**。在自己的机器上安装 [Ollama](https://ollama.com/library/qwen3.5:4b)，运行 `ollama run qwen3.5:4b`，密钥填 `ollama`。不收云端调用费，需要自己的内存和算力。VanBlog 在 Docker 里运行时，`127.0.0.1` 指容器自身。若两者在同一 Docker 网络中、服务名为 `ollama`，可填 `http://ollama:11434/v1`。

免费范围和限额以服务商当前说明为准。一次免费的文字测试不能保证模型支持所有助手操作。

### 连接 DeepSeek

[官方接口](https://api-docs.deepseek.com/zh-cn/)填 `https://api.deepseek.com`，旧地址末尾的 `/v1` 也可以保留。日常改稿选 `deepseek-flash`，复杂任务可以试 `deepseek-v4-pro`。看到旧名称 `deepseek-chat` 或 `deepseek-reasoner` 时，重新点一次预设、测试并保存。使用[开放平台密钥](https://platform.deepseek.com/api_keys)，API 按量收费。

- **找不到域名**（`ENOTFOUND` 或 `EAI_AGAIN`）时，先核对拼写。请求由博客服务器发出。即使浏览器能打开官网，也要检查服务器或容器能不能解析 `api.deepseek.com`。VanBlog 会在域名解析失败时尝试一次完整域名，不会重复提交生成请求。
- **401 或 403** 时，检查密钥和模型权限。**402** 时，检查余额。**429** 时，稍后再试或检查限额。

## 边写边问

先保存文章，再按 `⌘J` 或 `Ctrl+J`，就能在正文旁边提问。比如「帮我想三个标题，保留清晨散步的感觉」。可以拖动中间的分隔线调整宽度。手机上对话从底部展开。侧栏助手能按文章编号查阅已保存的版本，不能看到仅留在浏览器的修改。

想改一段话，选中它，在浮动工具栏里点「润色」「精简」或「译英文」。对照原文看完建议，点应用才会替换。需要撤回时可以打开历史版本。

![在编辑器旁边讨论一篇游记的标题](/assets/v2/agent-split-editor-light.webp)

## 在全屏里整理博客

在后台侧栏打开「VanBlog Agent」，或把刚才的对话切到全屏。切换后可以接着聊。试着问「哪些文章还没加标签？先给我看建议」，或者「把待审核的评论列出来」。

![在全屏窗口中查看对话](/assets/v2/agent-fullscreen-light.webp)

查询通常会直接执行。默认情况下，助手在发布、删除或修改设置前会停下来，列出要做的改动。核对文章和操作内容后，可以批准或拒绝。启用自动执行会跳过这一步。

## 接入自己的工具

MCP 是 AI 助手调用其他工具的一种方式。例如，想让助手也能查自己的知识库，可以在设置中添加支持 Streamable HTTP 的 MCP 服务。输入地址和认证信息，点「测试并发现工具」，核对清单后保存。只想查资料时可以设为只读。

## 从外部 AI 工具管理 VanBlog

把 Codex、Claude Code 等客户端接到 VanBlog 的 `/api/mcp` 接口，就可以在代码仓库里说「把这次改动写成给用户看的更新说明，存到博客草稿箱」。

外部客户端使用 API 令牌的权限，可以直接修改博客。内置助手的确认步骤只适用于后台会话。要限制外部工具的操作，请在对应客户端设置审批。

### 1. 生成 API Token

进入后台 **站点管理 → 系统设置 → Token 管理**，新建一个 API Token 并复制。

### 2. 客户端配置示例（Claude Code / Cursor / Codex）

```json
{
  "mcpServers": {
    "vanblog": {
      "type": "http",
      "url": "https://your-blog.com/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_VANBLOG_API_TOKEN"
      }
    }
  }
}
```

> 鉴权同时兼容 `Authorization: Bearer <TOKEN>` 与 `token: <TOKEN>` 两种请求头；`GET /api/mcp` 可直接查看当前站点的 MCP 能力清单。

### 3. 可用工具（当前版本共 50 个）

| 类别 | 工具名 | 说明 |
| --- | --- | --- |
| **文章与草稿** | `list_articles` / `get_article` / `create_article` / `update_article` / `delete_article` / `list_drafts` / `get_draft` / `create_draft` / `update_draft` / `publish_draft` | 列表检索、读取、发布、更新（自动存历史版本 + 触发 ISR）、草稿管理与软删除 |
| **分类与标签** | `list_categories` / `create_category` / `update_category` / `delete_category` / `list_tags` / `rename_tag` | 查询、创建、重命名、合并标签与分类治理 |
| **评论与反垃圾** | `list_comments` / `reply_comment` / `moderate_comment` / `delete_comment` / `get_comment_settings` / `update_comment_settings` | 筛选评论、博主回复、审核/置顶/删除、查看和修改违禁词等评论配置 |
| **站点设置** | `get_site_info` / `update_site_info` / `get_menus` / `update_menus` / `list_friend_links` / `upsert_friend_link` / `delete_friend_link` / `list_socials` / `upsert_social` / `delete_social` / `get_about` / `update_about` / `list_custom_pages` / `upsert_custom_page` / `delete_custom_page` / `get_layout_config` / `update_layout_config` | 读写站点元数据、多级导航菜单、友链、社交链接、关于页、自定义页面与自定义 CSS/JS/Head |
| **主题与插件** | `list_themes` / `activate_theme` / `update_theme_config` / `list_plugins` / `update_plugin` | 切换前台主题、调整主题样式/参数、启停与配置内置/自定义插件 |
| **深度数据分析** | `get_analytics`（`all` / `overview` / `viewer` / `article` / `health`） | 访客 PV/UV 趋势、热门阅读榜、分类/标签分布、无标签与大小写重复标签体检、评论状态统计 |
| **版本、图床与运维** | `list_revisions` / `restore_revision` / `list_images` / `polish_article` / `trigger_isr` | 历史版本回滚、图床查询、AI 润色与全站 ISR 刷新 |

还提供只读资料（文章列表、站点元信息、活跃主题与插件）及常用写作 Prompts（技术博客润色、周报整理、摘要生成）。
