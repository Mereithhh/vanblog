import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProfileImage } from "../components/ImageBox/ResilientImage";

(globalThis as { React?: typeof React }).React = React;

describe("ProfileImage", () => {
  it.each([
    [true, "/logo.svg", "/logo.svg#avatar"],
    [false, "/logo.svg", "/logo.svg"],
    [true, "https://example.com/logo.svg", "https://example.com/logo.svg"],
    [true, "/static/img/portrait.webp", "/static/img/portrait.webp"],
    [true, "", "/logo.svg#avatar"],
  ] as const)("uses the inset view only for the round default mark (rounded=%s, src=%s)", (rounded, src, expected) => {
    const html = renderToStaticMarkup(
      createElement(ProfileImage, { name: "VanBlog", size: 68, src, rounded, fallbackSrc: "/logo.svg" })
    );
    expect(html).toContain(`src="${expected}"`);
  });
});
