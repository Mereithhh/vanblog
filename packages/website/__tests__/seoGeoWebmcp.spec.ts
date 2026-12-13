import { describe, expect, it } from "vitest";
import { buildArticleJsonLd, buildWebsiteJsonLd, extractFaqItems } from "../utils/seoJsonLd";
import { buildStorefrontWebMcpTools } from "../utils/webmcp";

describe("Website SSR SEO/GEO JSON-LD & WebMCP", () => {
  it("builds WebSite + Person JSON-LD graph with SearchAction", () => {
    const ld = buildWebsiteJsonLd({
      siteName: "Mereith Blog",
      description: "Systems & AI",
      baseUrl: "https://www.mereith.com",
      author: "Mereith",
      socials: [{ value: "https://github.com/Mereithhh" }],
      siteLanguage: "zh-CN",
    });
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@graph"].find((n: any) => n["@type"] === "WebSite")?.potentialAction?.["@type"]).toBe(
      "SearchAction"
    );
    expect(ld["@graph"].find((n: any) => n["@type"] === "Person")?.sameAs).toContain(
      "https://github.com/Mereithhh"
    );
  });

  it("extracts FAQ items and builds BlogPosting + BreadcrumbList + FAQPage JSON-LD", () => {
    const md = `Intro paragraph.\n\n## FAQ\n\n### Does VanBlog support SQLite?\nYes, VanBlog ships with embedded Drizzle SQLite.\n\n### Does it support WebMCP?\nYes, both storefront and admin expose WebMCP tools.`;
    const faqs = extractFaqItems(md);
    expect(faqs).toHaveLength(2);
    expect(faqs[0].question).toContain("SQLite");

    const ld = buildArticleJsonLd({
      title: "VanBlog 2.0",
      slug: "vanblog-2",
      content: md,
      category: "Engineering",
      tags: ["VanBlog", "AI"],
      author: "Mereith",
      siteName: "Mereith Blog",
      siteUrl: "https://www.mereith.com",
    });
    const types = ld["@graph"].map((n: any) => n["@type"]);
    expect(types).toContain("BlogPosting");
    expect(types).toContain("BreadcrumbList");
    expect(types).toContain("FAQPage");
  });

  it("defines all 6 storefront WebMCP tools with proper readOnlyHint annotations", () => {
    const tools = buildStorefrontWebMcpTools({
      setLocale: () => {},
      toggleTheme: () => "dark",
    });
    const names = tools.map((t) => t.name);
    expect(names).toEqual([
      "search_posts",
      "get_current_post_markdown",
      "list_categories_and_tags",
      "switch_site_locale",
      "toggle_theme_mode",
      "post_comment",
    ]);
    expect(tools.find((t) => t.name === "search_posts")?.annotations?.readOnlyHint).toBe(true);
    expect(tools.find((t) => t.name === "post_comment")?.annotations?.readOnlyHint).toBe(false);
  });
});
