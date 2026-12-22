import { getProcessor } from "bytemd";
import gfm from "@bytemd/plugin-gfm";
import math from "@bytemd/plugin-math-ssr";
import type { SiteLocale } from "../../utils/i18n";
import { sanitizeMarkdownSchema } from "../../utils/markdownSanitize";
import { numberHeadings, parseNavStructure, type NavItem } from "../MarkdownTocBar/tools";
import { renderTocLabelHtml, tocLabelNeedsMath } from "../MarkdownTocBar/tocMath";
import { customCodeBlock } from "./codeBlock";
import { customContainer } from "./customContainer";
import { Heading, type HeadingOptions, type RenderedHeading } from "./heading";
import { highlightSsr } from "./highlightSsr";
import { Img } from "./img";
import { LinkTarget, type ExcerptLinks } from "./linkTarget";
import rawHTML from "./rawHTML";

// Only the result of the sanitized reader pipeline can be passed to StaticMarkdown.
export type ReaderHtml = string & { readonly __readerHtml: unique symbol };
export interface Reading {
  html: ReaderHtml;
  toc: NavItem[];
}

export function compileMarkdown(
  source: string, locale: SiteLocale, article?: ExcerptLinks, headings: HeadingOptions = {},
): ReaderHtml {
  try {
    const file = getProcessor({
      plugins: [
        rawHTML(), gfm(), highlightSsr(), math(), customContainer(),
        customCodeBlock(locale), LinkTarget(article), Heading(headings), Img(locale),
      ],
      remarkRehype: { allowDangerousHtml: true },
      sanitize: sanitizeMarkdownSchema,
    }).processSync(source || "");
    return file.toString() as ReaderHtml;
  } catch {
    // One malformed imported post must not break the whole feed. Never fall
    // back to treating raw Markdown as trusted HTML.
    if (headings.outline) headings.outline.length = 0;
    if (headings.pageHeading) headings.pageHeading.anchor = null;
    const text = String(source || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<pre>${text}</pre>` as ReaderHtml;
  }
}

// Preserve source math and duplicate anchors. Both outlines share these entries.
// The compiler runs at static generation, or on demand after a successful unlock.
export function compileReading(source: string, locale: SiteLocale): Reading {
  const headings: RenderedHeading[] = [];
  const html = compileMarkdown(source, locale, undefined, { outline: headings });
  const toc = numberHeadings(headings);
  // Keep existing public heading IDs. KaTeX expands equations into multiple
  // text nodes, so fetch the unexpanded label only for pages that need it.
  if (headings.length && html.includes('class="katex')) {
    try {
      const labels = parseNavStructure(source);
      if (labels.length === toc.length) {
        for (const item of toc) {
          const label = labels[item.index];
          if (label.level === item.level && tocLabelNeedsMath(label.text)) {
            item.text = label.text;
            item.mathHtml = renderTocLabelHtml(label.text);
          }
        }
      }
    } catch {
      // The original heading IDs and plain labels are still usable.
    }
  }
  return { html, toc };
}
