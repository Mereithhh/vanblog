import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { DemoNotice, DemoRelease } from "../components/DemoNotice";
import { isOfficialDemo } from "../utils/officialDemo";
import { LocaleProvider } from "../utils/localeContext";

(globalThis as { React?: typeof React }).React = React;

it("recognizes only the official demo origin", () => {
  expect(isOfficialDemo("https://blog-demo.mereith.com/")).toBe(true);
  expect(isOfficialDemo("https://blog-demo.mereith.com")).toBe(true);
  for (const url of [undefined, "https://other.example", "https://blog-demo.mereith.com.example"]) {
    expect(isOfficialDemo(url)).toBe(false);
  }
});

it.each(["zh-CN", "zh-TW", "en"])("separates public updates from self-hosted demo instructions in %s", locale => {
  const render = (content: React.ReactNode) => renderToStaticMarkup(
    <LocaleProvider defaultLocale={locale}>{content}</LocaleProvider>
  );
  const html = render(<DemoRelease sidebar />);
  expect(html).toContain('data-release-bar="v2.11.1"');
  expect(html).toContain('data-sidebar="true"');
  expect(html).toContain('aria-label="' + (locale === "en" ? "Dismiss update" : locale === "zh-TW" ? "關閉更新提示" : "关闭更新提示") + '"');
  expect(html).not.toContain("demo / demo");
  expect(html).toContain("https://vanblog.mereith.com/" + (locale === "en" ? "en/" : "") + "blog/vanblog-2-11-0");
  const hint = render(<DemoNotice />);
  expect(hint).toContain("demo / demo");
  expect(hint).toContain('href="/admin/user/login"');
  expect(hint).not.toContain("data-release-bar");
});
