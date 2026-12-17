import { describe, expect, it } from "vitest";
import { hasWidgets, widgetUrl } from "../components/ArticleWidgets";
describe("article widgets", () => {
  it("does not reserve a rail by default", () => {
    expect(hasWidgets({})).toBe(false);
    expect(hasWidgets({ adPosition: "off", adTitle: "ad" })).toBe(false);
    expect(hasWidgets({ recentPosts: true })).toBe(true);
  });
  it("rejects active content, credentials and network paths", () => {
    for (const value of [
      "javascript:alert(1)",
      "data:text/html,h",
      "//test.invalid",
      "/\\evil",
      "https://x@y.example",
      {},
      null,
    ])
      expect(widgetUrl(value)).toBe("");
    expect(widgetUrl("/about")).toBe("/about");
    expect(widgetUrl("https://example.org/?p=1")).toBe("https://example.org/?p=1");
  });
});
