import { useContext, useEffect, useRef } from "react";
import "katex/dist/katex.min.css";
import { useLocale } from "../../utils/localeContext";
import { isDarkPaintTheme } from "../../utils/mermaidTheme";
import { ThemeContext } from "../../utils/themeContext";
import type { ReaderHtml } from "./compile";
import { bindCodeCopyButtons, CODE_COPY_CLASS } from "./codeBlock";
import { bindImages } from "./img";

export default function StaticMarkdown({ html }: { html: ReaderHtml }) {
  const ref = useRef<HTMLDivElement>(null);
  const { locale, t } = useLocale();
  const { theme } = useContext(ThemeContext);
  // Mermaid replaces the original code fence. Remount only diagrams when their palette changes.
  const diagrams = html.includes("language-mermaid");
  const dark = diagrams && isDarkPaintTheme(theme);
  const paintKey = dark ? "dark" : "light";

  useEffect(() => {
    const body = ref.current;
    if (!body) return;
    const label = (selector: string, key: string) => {
      body.querySelectorAll<HTMLElement>(selector).forEach(el => {
        el.title = t(key);
        el.setAttribute("aria-label", t(key));
      });
    };
    label("." + CODE_COPY_CLASS, "copyCode");
    label(".reader-copy-image", "copyImage");
    label(".reader-copy-link", "copyLink");
    body.querySelectorAll<HTMLImageElement>(".reader-image > img").forEach(img => {
      img.setAttribute("aria-label", [t("zoomImage"), img.alt].filter(Boolean).join(" · "));
    });
    bindCodeCopyButtons(body);
    if (body.querySelector("img.img-zoom")) return bindImages(body, locale);
  }, [html, locale, t, paintKey]);

  useEffect(() => {
    const body = ref.current;
    if (!diagrams || !body) return;
    let active = true;
    let dispose: void | (() => void);
    void import("./mermaidViewer").then(({ bindMermaid }) => {
      if (active) dispose = bindMermaid(body, paintKey);
    }).catch(() => { /* The original code fence remains readable offline. */ });
    return () => {
      active = false;
      if (dispose) dispose();
    };
  }, [html, diagrams, paintKey]);

  return (
    <div className="markdown-body">
      <div className="markdown-body" ref={ref} key={paintKey}
        dangerouslySetInnerHTML={{ __html: html }}
        onClick={event => {
          // Native fragments handle headings and footnotes. Also support old user-content IDs.
          const href = (event.target as Element).closest("a")?.getAttribute("href");
          if (href?.startsWith("#") && /^#[a-zA-Z0-9_-]+$/.test(href)) {
            ref.current?.querySelector("#user-content-" + href.slice(1))?.scrollIntoView();
          }
        }}
      />
    </div>
  );
}
