import { describe, expect, it } from "vitest";
import { compileMarkdown, compileReading } from "../components/Markdown/compile";
import type { Article } from "../types/article";
import type { LayoutProps } from "../utils/getLayoutProps";
import { prepareFeed, preparePost } from "../utils/readerProps";

const site = { siteName: "Blog", baseUrl: "https://example.org", siteLanguage: "en" } as LayoutProps;
const post: Article = {
  id: 42, title: "VanBlog", category: "blog", tags: [], private: false,
  createdAt: "2026-01-01", updatedAt: "2026-01-02", pathname: "writing",
  content: "**Preview**\n\n<!-- more -->\n\nOnly in article\n\n## FAQ\n\n### Hello?\n\nWorld",
};

describe("static reader payloads", () => {
  it("moves only a duplicate opening about heading and preserves later fragment IDs", () => {
    const source = "## **关于我**\n\n简介\n\n## 关于我\n\n## 其他";
    const pageHeading = { title: "关于我", anchor: null };
    const html = compileMarkdown(source, "zh-CN", undefined, { pageHeading });
    expect(pageHeading.anchor).toBe("关于我");
    expect(html.trimStart()).toMatch(/^<p>简介/);
    expect(html).toContain('id="关于我-2"');
    expect(html).toContain('id="其他"');
    expect(compileReading(source, "zh-CN").toc).toHaveLength(3);
  });

  it("keeps distinct headings, nested headings, and later mentions of the page title", () => {
    for (const source of ["## Intro", "### About", "Hello\n\n## About", "> # About", "## [About](/bio)", "## About ![photo](/a.jpg)"]) {
      const pageHeading = { title: "About", anchor: null };
      const html = compileMarkdown(source, "en", undefined, { pageHeading });
      expect(pageHeading.anchor).toBeNull();
      expect(html).toContain("markdown-heading");
    }
  });

  it("does not ship a second copy of the Markdown or hidden feed content", () => {
    const [card] = prepareFeed([post], site, 1);
    expect(card.preview.html).toContain("<strong>Preview</strong>");
    expect(card).not.toHaveProperty("content");
    expect(JSON.stringify(card)).not.toContain("Only in article");
    const page = preparePost(post, site, "writer");
    expect(page.article).not.toHaveProperty("content");
    expect(page.reading.html).toContain("Only in article");
    expect(page.articleJsonLd["@graph"][0].url).toBe("https://example.org/post/writing");
    expect(JSON.stringify(page.articleJsonLd)).toContain("FAQPage");
  });

  it("discards even accidentally supplied private content before serializing props", () => {
    const locked = { ...post, private: true, content: "## PRIVATE_SENTINEL" };
    const page = preparePost(locked, site, "writer");
    expect(page.reading).toBeNull();
    expect(page.articleJsonLd).toBeNull();
    expect(JSON.stringify([page, prepareFeed([locked], site, 1)])).not.toContain("PRIVATE_SENTINEL");
  });

  it("isolates malformed imported headings and escapes the plain text fallback", () => {
    const broken = "## Bad \ud83d\n\n<script>alert(1)</script>";
    const { html, toc } = compileReading(broken, "en");
    expect(toc).toEqual([]);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(prepareFeed([{ ...post, content: broken }, post], site, 1)[1].preview.html)
      .toContain("<strong>Preview</strong>");
  });

  it("uses the real heading IDs for duplicate equations and omits hidden footnote headings", () => {
    const { html, toc } = compileReading("## A $a^2$\n\n## A $a^2$\n\nNote[^1]\n\n[^1]: test", "en");
    expect(toc).toHaveLength(2);
    expect(toc[1].anchor).toBe(toc[0].anchor + "-2");
    for (const item of toc) {
      expect(item.text).toBe("A $a^2$");
      expect(item.mathHtml).toContain('class="katex"');
      expect(html).toContain(' id="' + item.anchor + '"');
    }
  });
});
