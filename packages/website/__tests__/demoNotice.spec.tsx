import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { DemoNotice } from "../components/DemoNotice";
import { LocaleProvider } from "../utils/localeContext";

(globalThis as { React?: typeof React }).React = React;

it.each(["zh-CN", "zh-TW", "en"])("links only the official demo to the update in %s", locale => {
  const render = (baseUrl: string) => renderToStaticMarkup(
    <LocaleProvider defaultLocale={locale}>
      <DemoNotice baseUrl={baseUrl} />
    </LocaleProvider>
  );
  const html = render("https://blog-demo.mereith.com/");
  expect(html).toContain("v2.8.1");
  expect(html).toContain("demo / demo");
  expect(html).toContain("https://vanblog.mereith.com/" + (locale === "en" ? "en/" : "") + "blog/vanblog-2-8-1");
  expect(render("https://other.example")).not.toContain("vanblog.mereith.com");
  expect(render("https://blog-demo.mereith.com.example")).not.toContain("v2.8.1");
});
