---
title: 定制化（嵌入自定义 HTML、CSS、JS）
icon: wand-magic-sparkles
---

VanBlog 通过定制化功能允许你在页面中嵌入自己的 HTML、CSS、JS 片段。

<!-- more -->

## 设置方法

使用 `站点管理/系统设置/定制化` 选项卡。

![定制化](https://www.mereith.com/static/img/9489039722c6c97a5232fad790356d9c.clipboard-2022-09-02.png)

定制化功能默认开启，你可以在布局设置中关闭它。这样即便设置了定制化相关的代码，也不会生效。

::: tip

定制化使用 VSCode 同款的代码编辑器，支持自动补全。

:::

## 自定义 HTML

自定义的 HTML 代码将被插入到每个前台页面布局组件的**最下方**。

## 自定义 CSS

自定义 CSS 的代码，会被插入到前台每个页面 `<head>` 中的 `<style>` 标签内。

::: tip 常见内置元素选择器

- `#nav` 导航栏
- `#nav-mobile` 移动端的抽屉导航栏
- `.markdown-body` 文章主题内容
- `#post-card` 文章卡片
- `#author-card` 作者卡片
- `#toc-card` 目录卡片

:::

## 自定义脚本

你可以写一些自定义的 `js` 代码，这些代码会被加载到前台每个页面布局组件的最下面的 `script` 标签内。

值得注意的是： **_自定义的代码将会在页面可交互前被加载_**，这意味着您想操作 DOM，需要这样：

```js
window.onload = () => {
  const el = document.querySelector('#nav');
};
```

## 接入 Umami 等第三方统计

VanBlog 没有单独的 Umami 开关。把官方跟踪脚本放到定制化里即可，和内置的 Google Analytics / 百度统计可以并存。

推荐用 **自定义 HTML (head)**（首屏源码里就有，适合带 `data-*` 的 script）：

```html
<script
  defer
  src="https://cloud.umami.is/script.js"
  data-website-id="你的-Website-ID"
></script>
```

自建 Umami 时把 `src` 换成你的脚本地址。保存前确认 **站点配置 / 布局设置** 里「是否开启定制化功能」为开启。

也可以把同样的标签放到 **自定义 HTML (body)**。**自定义 Script** 只能写 JavaScript（不是 HTML），需要自己 `createElement('script')` 再设置 `data-website-id`。

Google Analytics 请用站点配置里的测量 ID 字段，不要在这里再贴一份 gtag。说明见 [访客统计](../features/visitor.md#进阶分析) 与 [FAQ](../faq/usage.md#配置了-google-analytics-但谷歌显示尚未收到数据)。

## 使用演示

要添加 [Sakana! Widget](https://github.com/dsrkafuu/sakana-widget) 挂件，请将以下代码放入自定义 HTML。

从 2.2.1 起，窗口宽度小于 1280 像素时，VanBlog 会隐藏旧示例中固定定位的挂件，避免遮挡正文。其他固定悬浮装饰也可以在最外层元素上添加 `data-vanblog-desktop-only`，获得相同的效果。

```html
<div id="sakana-widget" data-vanblog-desktop-only style="position: fixed;bottom: 20px;right:40px;"></div>
<script>
  function initSakanaWidget() {
    new SakanaWidget({ autoFit: true }).setState({ i: 0.001, d: 1 }).mount('#sakana-widget');
  }
</script>
<script
  async
  onload="initSakanaWidget()"
  src="https://cdn.jsdelivr.net/npm/sakana-widget@2.2.2/lib/sakana.min.js"
></script>
```

你就可以得到一个挂件，最终效果如下。

![设置效果](https://www.mereith.com/static/img/1490762740df7e864117dfd46a66470e.clipboard-2022-09-02.png)
