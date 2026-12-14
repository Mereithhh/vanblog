import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ThemedHomeView, ThemedHomeProps } from "../components/ThemeLayouts";
import { LocaleProvider } from "../utils/localeContext";
import { ThemeLayoutBlueprint } from "../utils/getLayoutProps";

(globalThis as { React?: typeof React }).React = React;
const themes: { themeId: string; manifest: { layout: ThemeLayoutBlueprint } }[] =
  JSON.parse(readFileSync(path.join(__dirname, "../../../docs/public/marketplace/themes.json"), "utf8")).themes;
const post = {
  id: 1, title: "海边日记", pathname: "coast-to-coast", content: ":::info\n读**完**再走<br/>\n:::",
  createdAt: "2026-01-10", updatedAt: "2026-01-10", private: false,
  category: "Notes", tags: ["旅行"],
};
const posts = [post, { ...post, id: 2, pathname: "hidden", title: "上锁的日记", private: true,
  content: "DO-NOT-RENDER", cover: "/DO-NOT-RENDER.jpg" }];

describe.each(themes.filter(theme => theme.manifest.layout.shell !== "classic"))("$themeId journal", theme => {
  const render = (currPage = 1, articles = posts, locale = "zh-CN") => {
    const props: ThemedHomeProps = {
      layoutProps: { activeThemeId: theme.themeId, activeThemeLayout: theme.manifest.layout,
        siteName: "日记", siteDesc: "一页一日", categories: ["Notes"], openArticleLinksInNewWindow: "true" } as ThemedHomeProps["layoutProps"],
      authorCardProps: { author: "M", logo: "", desc: "", logoDark: "", socials: [],
        postNum: 2, catelogNum: 1, tagNum: 1, showSubMenu: "false", showRSS: "true" },
      articles, currPage, pageNav: "PAGE_NAV",
    };
    return renderToStaticMarkup(createElement(LocaleProvider, { defaultLocale: locale,
      children: createElement(ThemedHomeView, props) }));
  };
  it("keeps each title once, including page two, and never renders locked content", () => {
    for (const page of [1, 2]) {
      const html = render(page);
      expect(html.match(/<article /g)).toHaveLength(2);
      expect(html.match(/海边日记/g)).toHaveLength(1);
      expect(html).toMatch(/<a (?=[^>]*target="_blank")(?=[^>]*href="\/post\/coast-to-coast")/);
      expect(html).toContain("读完再走");
      expect(html).not.toContain("DO-NOT-RENDER");
      expect(html).toContain("PAGE_NAV");
      if (page === 2) expect(html).not.toContain("data-lead");
    }
  });
  it("has an empty state, localized password hint, and view/comment metrics", () => {
    expect(render(1, [], "en")).toContain("No public posts yet.");
    expect(render(1, posts, "zh-TW")).toContain("輸入密碼後可閱讀");
    const html = render(1, posts, "zh-CN");
    if (theme.manifest.layout.shell !== "academic") {
      expect(html).toContain("data-article-viewer");
      expect(html).toContain('class="waline-comment-count" data-path="/post/coast-to-coast"');
    }
  });
});
