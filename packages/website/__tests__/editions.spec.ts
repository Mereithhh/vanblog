import React, { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { EditionHeader, isStudioFeed, resolveHeader } from "../components/NavBar/EditionHeader";
import MenuItem from "../components/NavBar/item";
import { siteDateFormatter } from "../utils/siteDate";
import { AcademicHome } from "../components/ThemeLayouts/AcademicHome";
import type { ThemedHomeProps } from "../components/ThemeLayouts";
import type { ThemeLayoutBlueprint } from "../utils/getLayoutProps";

(globalThis as { React?: typeof React }).React = React;
const themes: { themeId: string; manifest: { layout: ThemeLayoutBlueprint } }[] = JSON.parse(
  readFileSync(path.join(__dirname, "../../../docs/public/marketplace/themes.json"), "utf8"),
).themes;

describe("site-wide header contract", () => {
  it("keeps every official masthead distinct and preserves navigation for older packages", () => {
    expect(themes).toHaveLength(15);
    expect(new Set(themes.map((t) => resolveHeader(t.manifest.layout))).size).toBe(15);
    expect(resolveHeader({ shell: "classic" })).toBe("classic");
    expect(resolveHeader({ shell: "studio", header: "glacier" })).toBe("glacier");
    expect(resolveHeader({ shell: "studio" })).toBe("classic");
    expect(isStudioFeed({ shell: "studio", header: "studio", cardColumns: 1 })).toBe(false);
    expect(themes.filter(t => isStudioFeed(t.manifest.layout)).map(t => t.themeId)).toEqual(["vanblog-v2"]);
    expect(resolveHeader({ shell: "cactus", header: "unknown" })).toBe("classic");
    expect(resolveHeader({ shell: "academic" })).toBe("academic");
    expect(resolveHeader({ shell: "motion" })).toBe("harbor");
    expect(resolveHeader({ shell: "motion", header: "unknown" })).toBe("harbor");
  });
  it.each(themes)(
    "$themeId keeps links and tools on both pages",
    ({ manifest }) => {
      const variant = resolveHeader(manifest.layout);
      if (variant === "classic") throw Error("missing themed header");
      for (const home of [true, false]) {
        const markup = renderToStaticMarkup(
          h(EditionHeader, {
            variant,
            home,
            name: "云山",
            description: "一册",
            layout: manifest.layout,
            menuButton: "MOBILE",
            actions: "ACTIONS",
            topics: "TOPICS",
            menu: "NAVIGATION",
          }),
        );
        expect(markup).toContain('data-header="' + variant + '"');
        for (const value of ["MOBILE", "ACTIONS", "TOPICS", "NAVIGATION", "云山"]) {
          expect(markup.split(value)).toHaveLength(2);
        }
        expect(markup).toContain('href="/"');
        if (!home) expect(markup).not.toContain("<h1");
      }
    },
  );
});

it("uses the author's categories, omits missing fields and does not invent publications", () => {
  const article = {
    id: 1,
    title: "街道研究",
    preview: { summary: "摘要" },
    private: false,
    category: "会议",
    tags: [],
    createdAt: "2024-06-01",
    updatedAt: "2025-01-01",
  };
  const props: ThemedHomeProps = {
    layoutProps: {
      siteName: "实验室",
      research: {
        affiliation: "研究所",
        publications: "期刊，会议",
        projects: "proJect",
        cvUrl: "/cv.pdf",
        scholarUrl: "javascript:alert(1)",
      },
    } as ThemedHomeProps["layoutProps"],
    authorCardProps: { author: "林", socials: [] } as ThemedHomeProps["authorCardProps"],
    articles: [
      article,
      { ...article, id: 2, category: "PROJECT", title: "地图" },
      { ...article, id: 3, category: "随笔", title: "旅行" },
    ],
    currPage: 1,
    pageNav: "NEXT",
  };
  const markup = renderToStaticMarkup(h(AcademicHome, props));
  expect(markup).toMatch(
    /data-section="publications".*2024.*街道研究.*data-section="projects".*地图.*data-section="researchNotes".*旅行/,
  );
  expect(markup).toContain('href="/cv.pdf"');
  expect(markup).not.toContain("javascript:");
  expect(markup).toContain("研究所");
  expect(markup).toContain("NEXT");
  const plain = renderToStaticMarkup(h(AcademicHome, { ...props, articles: [props.articles[2]] }));
  expect(plain).not.toContain('data-section="publications"');
  expect(plain).not.toContain('data-section="projects"');
});

it.each(["/category", "https://example.org"])("renders the submenu for %s", (value) => {
  const item = {
    id: 1,
    name: "分类",
    level: 0,
    value,
    children: [{ id: 2, name: "笔记", level: 1, value: "/notes" }],
  };
  const markup = renderToStaticMarkup(h(MenuItem, { item, currentPath: "/notes" }));
  expect(markup).toContain('href="/notes"');
  expect(markup).toContain('aria-current="page"');
  expect(markup).toMatch(/<\/a><ul class="nav-children/);
});

it("keeps the publishing site's calendar date across midnight and year boundaries", () => {
  const instant = "2026-12-31T17:00:00Z";
  expect(siteDateFormatter("Asia/Shanghai")(instant)).toBe("2027-01-01");
  expect(siteDateFormatter("UTC")(instant)).toBe("2026-12-31");
  expect(siteDateFormatter("UTC")("invalid")).toBe("");
});

it("formats donation timestamps consistently through midnight and DST", () => {
  const format = siteDateFormatter("America/New_York", true);
  expect(format("2025-03-09T06:59:59Z")).toBe("2025-03-09 01:59:59");
  expect(format("2025-03-09T07:00:00Z")).toBe("2025-03-09 03:00:00");
  expect(siteDateFormatter("Asia/Shanghai", true)("2025-01-01T16:00:00Z")).toBe("2025-01-02 00:00:00");
});

it("keeps floating submenu items inset with matching radii and a hover bridge", () => {
  const css = readFileSync(path.join(__dirname, "../styles/editions.css"), "utf8");
  expect(css).toMatch(/\.nav-children\s*\{[\s\S]*padding:\s*0\.35rem[\s\S]*border-radius:\s*0\.75rem/);
  expect(css).toMatch(/\.nav-children::before\s*\{[\s\S]*bottom:\s*100%/);
  expect(css).toMatch(/\.nav-children\s*>\s*li\s*\{[\s\S]*border-radius:\s*0\.5rem[\s\S]*overflow:\s*hidden/);
});
