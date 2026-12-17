import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { inlineStyle } from "../utils/inlineStyle";

it("preserves CSS selectors, quotes, combinators and query strings before hydration", () => {
  const css = '[data-post-type="article"] > p {font-family:"Noto Serif";background:url(/a?x=1&y=2)}';
  expect(renderToStaticMarkup(<style dangerouslySetInnerHTML={inlineStyle(css)} />))
    .toBe(`<style>${css}</style>`);
});

it("keeps embedded end tags inside the style element", () => {
  const css = 'p::after{content:"</Style><script>bad()</script>"}/* </style\n> </STYLE/> */';
  const html = renderToStaticMarkup(<style dangerouslySetInnerHTML={inlineStyle(css)} />);
  expect(html.match(/<\/style/gi)).toHaveLength(1);
  expect(html).toContain('\\3c /Style>');
});
