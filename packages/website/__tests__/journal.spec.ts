import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { prepareFeed } from "../utils/readerProps";
import { ThemedHomeView, ThemedHomeProps } from "../components/ThemeLayouts";
import { LocaleProvider } from "../utils/localeContext";
import { ThemeLayoutBlueprint } from "../utils/getLayoutProps";

(globalThis as { React?: typeof React }).React = React;
const themes: { themeId: string; manifest: { layout: ThemeLayoutBlueprint } }[] =
  JSON.parse(readFileSync(path.join(__dirname, "../../../docs/public/marketplace/themes.json"), "utf8")).themes;
const post = {
  id: 1, title: "海边日记", pathname: "coast-to-coast", content: ":::info\n读**完**再走<br/>\n:::",
  createdAt: "2026-01-10", updatedAt: "2026-01-10", private: false, disableComments: false,
  category: "Notes", tags: ["旅行"],
};
const posts = [post, { ...post, id: 2, pathname: "hidden", title: "上锁的日记", private: true,
  content: "DO-NOT-RENDER", cover: "/DO-NOT-RENDER.jpg" }];

describe.each(themes.filter(theme => theme.manifest.layout.shell !== "classic"))("$themeId journal", theme => {
  const render = (currPage = 1, articles = posts, locale = "zh-CN", options: Partial<ThemedHomeProps["layoutProps"]> = {}) => {
    const layoutProps = { activeThemeId: theme.themeId, activeThemeLayout: theme.manifest.layout,
      siteName: "日记", siteDesc: "一页一日", categories: ["Notes"], openArticleLinksInNewWindow: "true", ...options } as ThemedHomeProps["layoutProps"];
    const props: ThemedHomeProps = {
      layoutProps,
      authorCardProps: { author: "M", logo: "", desc: "", logoDark: "", socials: [],
        postNum: 2, catelogNum: 1, tagNum: 1, showSubMenu: "false", showRSS: "true" },
      articles: prepareFeed(articles, layoutProps, currPage), currPage, pageNav: "PAGE_NAV",
    };
    return renderToStaticMarkup(createElement(LocaleProvider, { defaultLocale: locale,
      children: createElement(ThemedHomeView, props) }));
  };
  if (theme.manifest.layout.shell === "motion") {
    it("leaves a single post readable without scripting and omits fake prev/next stops", () => {
      const html = render(1, [post], "en", { disableMotion: true });
      expect(html).toContain('data-static="true"');
      expect(html).not.toContain("data-step=");
      expect(html).toContain('href="/post/coast-to-coast"');
      expect(render(1, [])).not.toContain('class="motion-stage"');
    });
  }

  if (theme.themeId === "photo-journal") {
    it("shows only public covers, keeps text posts in the index and skips empty strips", () => {
      expect(render()).not.toContain('class="photo-stage"');
      const html = render(1, [{ ...post, cover: "/east.jpg" }, posts[1],
        { ...post, id: 3, cover: "   ", title: "日常", pathname: "notes" }], "en");
      expect(html.match(/<figure/g)).toHaveLength(1);
      expect(html.match(/<article /g)).toHaveLength(3);
      expect(html).toContain('src="/east.jpg"');
      expect(html).toContain('class="photo-tools" hidden');
      expect(html).toContain("All posts");
      expect(html).toContain("Show summary");
      expect(html).not.toContain("DO-NOT-RENDER");
    });
  }

  if (theme.themeId === "film-arc") {
    it("uses uploaded covers only on public prints", () => {
      const html = render(1, [{ ...post, cover: "/sunset.jpg" }, posts[1]]);
      expect(html).toContain("/sunset.jpg");
      expect(html).not.toContain("DO-NOT-RENDER.jpg");
    });
  }

  if (theme.themeId === "vanblog-v2") {
    it("puts the title before metadata, keeps the author and only uses explicit public covers", () => {
      for (const page of [1, 2]) {
        const html = render(page);
        expect(html).toContain("studio-feed");
        expect(html).toContain('id="author-card"');
        expect(html).toContain("一页一日");
        expect(html).not.toMatch(/journal-cover|journal-mast|data-lead/);
        expect(html.indexOf("海边日记")).toBeLessThan(html.indexOf("journal-meta"));
      }
      const html = render(1, [{ ...post, cover: "/coast.jpg",
        content: "读**完**再走\n\n~~~js\nlet a = 1;\n~~~\n\n<!-- more -->\nHIDDEN" }]);
      expect(html).toContain('src="/coast.jpg"');
      expect(html).toContain("<strong>完</strong>");
      expect(html).toContain("code-block-wrapper");
      expect(html).not.toContain("HIDDEN");
    });
  }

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
    expect(html).toContain("data-article-viewer");
    expect(html).toContain('class="waline-comment-count" data-path="/post/coast-to-coast"');
    expect(html).toContain('href="/post/coast-to-coast#vanblog-comment-list"');
    expect(html).not.toContain('data-path="/post/hidden"');
  });

  it("honors site and per-article settings without empty counters", () => {
    const hidden = render(1, posts, "en", { showViewCount: "false", enableComment: "false" });
    expect(hidden).not.toMatch(/journal-metrics|data-article-viewer|waline-comment-count/);
    const html = render(1, [{ ...post, disableComments: true }]);
    expect(html).toContain("data-article-viewer");
    expect(html).not.toContain("waline-comment-count");
  });
  if (theme.manifest.layout.shell === "academic") {
    it("indexes only populated sections and preserves the complete publication date", () => {
      expect(render()).not.toContain("research-index");
      const html = render(1, [post, { ...posts[1], category: "Papers" }]);
      expect(html).toContain('href="#research-publications"');
      expect(html).toContain('id="research-publications"');
      expect(html).not.toContain('#research-projects');
      expect(html).toMatch(/datetime="2026-01-10"/i);
    });
  }
});
