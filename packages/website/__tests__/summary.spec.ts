import { describe, expect, it } from "vitest";
import { articleSummary, studioExcerpt } from "../utils/summary";

describe("themed cards", () => {
  it("bounds Studio Markdown and leaves media, diagrams and heading IDs on the article page", () => {
    const note = "~~~sh\npwd\n~~~";
    expect(studioExcerpt(note)).toBe(note);
    expect(studioExcerpt("A `command`\n\n<!-- MORE -->\nB")).toBe("A `command`");
    for (const content of ["# Title", "![alt](/cover.jpg)", "~~~mermaid\ngraph LR\n~~~",
      "<iframe></iframe>", "x".repeat(513), "a\n".repeat(11)]) {
      expect(studioExcerpt(content + "\n\n<!-- more -->")).toBeUndefined();
    }
  });
  it("keeps names, URLs and inline commands, but removes markup and fenced source", () => {
    expect(articleSummary(":::info\n[van-blog](https://host/a_(b))<br/>\n`a_b -v` https://a-b.io/x_y\n:::\n\n~~~js\nsecret\n~~~\n<!-- More -->hidden"))
      .toBe("van-blog a_b -v https://a-b.io/x_y");
  });
  it("removes the demo announcement wrapper and preserves hyphenated domains", () => {
    expect(articleSummary(':::info{title="欢迎！"}\n访问 https://blog-demo.mereith.com<br/>\n:::'))
      .toBe("访问 https://blog-demo.mereith.com");
  });
  it("handles a partial break and does not split Unicode characters", () => {
    expect(articleSummary("🙂日记<br/")).toBe("🙂日记");
    expect(articleSummary("🙂日记", 1)).toBe("🙂…");
  });
  it("omits image URLs, preserves punctuation and joins Chinese emphasis", () => {
    expect(articleSummary("![cover](/hero.jpg)\n\n写**技术**文章 - 2026-12-14")).toBe("写技术文章 - 2026-12-14");
  });
});
