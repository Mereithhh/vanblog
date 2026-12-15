import { Viewer } from "@bytemd/react"
import gfm from '@bytemd/plugin-gfm';
import math from '@bytemd/plugin-math-ssr';
import { highlightSsr } from "./highlightSsr";
import { customContainer } from './customContainer';
import "katex/dist/katex.min.css";
import rawHTML from "./rawHTML";
import { customCodeBlock } from "./codeBlock";
import { LinkTarget, type ExcerptLinks } from "./linkTarget";
import { Heading } from "./heading";
import { Img } from "./img";
import { sanitizeMarkdownSchema } from "../../utils/markdownSanitize";
import { useContext, useMemo } from "react";
import { useLocale } from "../../utils/localeContext";
import { ThemeContext } from "../../utils/themeContext";
import { isDarkPaintTheme } from "../../utils/mermaidTheme";
import { mermaidForViewer } from "./mermaidViewer";

export const sanitize = sanitizeMarkdownSchema;
export default function ({ content, article }: { content: string; article?: ExcerptLinks }) {
  const { theme } = useContext(ThemeContext);
  const { locale } = useLocale();
  const paintKey = isDarkPaintTheme(theme) ? "dark" : "light";
  const plugins = useMemo(
    () => [
      rawHTML(),
      gfm(),
      highlightSsr(),
      math(),
      mermaidForViewer({ theme }),
      customContainer(),
      customCodeBlock(locale),
      LinkTarget(article),
      Heading(),
      Img(locale),
    ],
    [theme, locale, article?.href, article?.target],
  );
  return <div className="markdown-body" onClickCapture={(event) => {
    // ByteMD interpolates raw fragments into querySelector. Let the browser
    // and the reader's hash handler handle encoded and punctuated IDs instead.
    const href = (event.target as Element).closest("a")?.getAttribute("href");
    if (href?.startsWith("#") && /[^a-zA-Z0-9_-]/.test(href.slice(1))) event.stopPropagation();
  }}>
    <Viewer key={paintKey} value={content} plugins={plugins} remarkRehype={{ allowDangerousHtml: true }} sanitize={sanitize} />
  </div>
}
