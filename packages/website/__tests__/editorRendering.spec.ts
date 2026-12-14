import { describe, expect, it } from "vitest";
import { getProcessor } from "bytemd";
import gfm from "@bytemd/plugin-gfm";
import { customContainer } from "../components/Markdown/customContainer";
import { customCodeBlock } from "../components/Markdown/codeBlock";
import { Heading } from "../components/Markdown/heading";
import { Img } from "../components/Markdown/img";
import { parseNavStructure } from "../components/MarkdownTocBar/tools";
import { articleOverviewMarkdown } from "../utils/articleExcerpt";
import { findNavItemByHash } from "../utils/headingHash";
import { sanitizeMarkdownSchema } from "../utils/markdownSanitize";
import { articleSummary } from "../utils/summary";
import { buildArticleJsonLd } from "../utils/seoJsonLd";

const render = (markdown: string) => getProcessor({
  plugins: [gfm(), customContainer(), customCodeBlock(), Heading(), Img()],
  sanitize: sanitizeMarkdownSchema,
}).processSync(markdown).toString();

describe("public rendering of editor content", () => {
  it("keeps the example while classic, journal and share previews stop at the actual divider", () => {
    const intro = "先看示例\n\n~~~md\n<!-- more -->\n~~~\n\nread-only 标题\n\n";
    const content = intro + "<!-- More -->\n\n这里是正文。";
    expect(articleOverviewMarkdown(content)).toBe(intro);
    expect(articleSummary(content)).toBe("先看示例 read-only 标题");
    expect(buildArticleJsonLd({title: "测试", slug: "test", content})["@graph"][0].description).toBe(articleSummary(content));
    expect(render(content)).toContain("&#x3C;!-- more -->");
    expect(render(content)).toContain("这里是正文。");
  });

  it("allows inline excerpt markers but ignores quoted examples", () => {
    expect(articleOverviewMarkdown("文中 `<!-- more -->` 示例<!--more-->后文")).toBe("文中 `<!-- more -->` 示例");
    expect(articleOverviewMarkdown("🙂记录", 1)).toBe("🙂");
  });

  it.each(["info", "note", "warning", "tip", "danger"])("renders %s with an escaped title and rich body", (kind) => {
    const html = render(':::' + kind + '{title="<b>拍摄</b>"}\n**出发**前\n\n- 带上相机\n:::\n');
    expect(html).toContain('class="custom-container ' + kind + '"');
    expect(html).toContain("&#x3C;b>拍摄&#x3C;/b>");
    expect(html).not.toContain("<b>拍摄</b>");
    expect(html).toContain("<strong>出发</strong>");
    expect(html).toContain("<li>带上相机</li>");
  });

  it("keeps plain preformatted HTML readable without generating a code toolbar", () => {
    const html = render("<pre>raw text</pre>");
    expect(html).toContain("<pre>raw text</pre>");
    expect(html).not.toContain("code-copy-btn");
  });

  it("retains unique, shareable heading anchors without changing visible titles", () => {
    const md = "## 同名\n\n## ![空](/image.png)\n\n### 同名\n\n## 同名-2\n\n## 同名";
    const items = parseNavStructure(md);
    expect(items.map(i => i.text)).toEqual(["同名", "同名", "同名-2", "同名"]);
    const ids = items.map(i => i.anchor);
    expect(new Set(ids).size).toBe(4);
    const html = render(md);
    for (const item of items) {
      expect(html).toContain(' id="' + item.anchor + '"');
      expect(findNavItemByHash(items, "#" + encodeURIComponent(item.anchor))).toBe(item);
    }
  });

  it("keeps links and inline icons intact, captions only standalone pictures", () => {
    const html = render('[![外链](/icon.png)](/target)\n\n文字 ![图标](/icon.png)\n\n![照片](/picture.png "河畔")');
    expect(html.match(/<figure/g)).toHaveLength(1);
    expect(html).toContain('<a href="/target"><img');
    expect(html).toContain('<figcaption>河畔</figcaption>');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('reader-copy-image');
  });
});
