import { Article } from "../../types/article";
import { useState } from "react";
import { useLocale } from "../../utils/localeContext";
import { archivePostCount } from "../../utils/i18n";
import ArticleList from "../ArticleList";
import {
  CATEGORY_EXPAND_CHEVRON,
  expandControlAriaExpanded,
} from "../../utils/categoryExpand";

export default function (props: {
  date: string;
  periodKey?: string;
  articles: Article[];
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showYear?: boolean;
  compact?: boolean;
  openArticleLinksInNewWindow: boolean;
}) {
  const [internalOpen, setInternalOpen] = useState(Boolean(props.defaultOpen));
  const isControlled = props.open !== undefined;
  const visible = isControlled ? Boolean(props.open) : internalOpen;
  const setVisible = (next: boolean) => {
    if (!isControlled) {
      setInternalOpen(next);
    }
    props.onOpenChange?.(next);
  };
  const { locale } = useLocale();
  const dateClass = props.compact
    ? "text-lg md:text-xl font-bold dark:text-dark"
    : "text-xl md:text-2xl font-bold dark:text-dark";
  const panelId = `timeline-articles-${encodeURIComponent(props.periodKey ?? props.date)}`;
  return (
    <div
      className="mb-4 overflow-hidden"
      data-timeline-item={props.date}
      data-expanded={expandControlAriaExpanded(visible)}
    >
      <button
        type="button"
        aria-expanded={visible}
        aria-controls={panelId}
        onClick={() => {
          setVisible(!visible);
        }}
        className="flex items-center min-h-10 mb-2 w-full text-left bg-transparent border-0 p-0 cursor-pointer group"
      >
        <span className={dateClass + " min-w-0 [overflow-wrap:anywhere]"}>{props.date}</span>

        <span className="ml-2 shrink-0 text-sm md:text-base text-gray-600 font-normal dark:text-slate-300">
          {archivePostCount(locale, props.articles.length)}
        </span>
        <span
          aria-hidden="true"
          data-expand-chevron=""
          className="ml-auto grid size-8 shrink-0 place-items-center rounded-full text-gray-600 dark:text-slate-300 group-hover:bg-gray-100 dark:group-hover:bg-zinc-700"
        >
          <span
            className={`inline-block font-mono text-base motion-safe:transition-transform duration-200 ${
              visible ? "rotate-90" : ""
            }`}
          >
            {CATEGORY_EXPAND_CHEVRON}
          </span>
        </span>
      </button>
      <div
        id={panelId}
        className="grid motion-safe:transition-[grid-template-rows]"
        aria-hidden={!visible}
        ref={(panel) => { if (panel) panel.inert = !visible; }}
        style={{ gridTemplateRows: visible ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 min-w-0 overflow-hidden">
          <ArticleList
            articles={props.articles}
            showYear={props.showYear}
            openArticleLinksInNewWindow={props.openArticleLinksInNewWindow}
          />
        </div>
      </div>
    </div>
  );
}
