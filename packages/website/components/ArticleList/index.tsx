import { useSiteDate } from "../../utils/siteDate";
import Link from "next/link";

import { getTarget } from "../Link/tools";
import { type Article } from "../../types/article";
import { getArticlePath } from "../../utils/getArticlePath";
import { useLocale } from "../../utils/localeContext";

function SearchResult({ article, date, pattern }: { article: Article; date: string; pattern: RegExp }) {
  const { t } = useLocale();
  const highlight = (text: string) => text.split(pattern).map((part, index) =>
    index % 2 ? <mark key={index}>{part}</mark> : part
  );
  const tag = article.tags?.find(value => pattern.test(value));
  const category = article.category && pattern.test(article.category);
  return (
    <>
      <span className="block text-[15px] leading-6 font-medium">{highlight(article.title)}</span>
      <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-gray-600 dark:text-slate-300">
        <time dateTime={article.createdAt}>{date}</time>
        {!pattern.test(article.title) && (
          <span>{tag ? <>{t("matchTag")} · {highlight(tag)}</>
            : category ? <>{t("matchCategory")} · {highlight(article.category)}</>
            : t("matchContent")}</span>
        )}
      </span>
    </>
  );
}

export default function ArticleList(props: {
  articles: Article[];
  showYear?: boolean;
  query?: string;
  openArticleLinksInNewWindow: boolean;
  onClick?: () => void;
  /** Optional data-* attr on each result <a>, used by the search dialog. */
  itemAttr?: string;
}) {
  const fmtDate = useSiteDate();
  const pattern = props.query
    ? new RegExp("(" + props.query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "iu")
    : null;
  return (
    <div className="reader-article-list" onClick={props.onClick}>
      {props.articles.map((article) => (
        <Link
          href={`/post/${getArticlePath(article)}`}
          key={article.id}
          className={pattern
            ? "block px-2 py-3 rounded-md text-gray-700 dark:text-dark hover:bg-gray-100 dark:hover:bg-dark-2"
            : "group flex items-baseline gap-2 md:gap-4 py-1.5 border-b border-dashed border-gray-200 hover:border-gray-400 dark:border-dark-2 dark:hover:border-nav-dark-light"}
          target={getTarget(props.openArticleLinksInNewWindow)}
          {...(props.itemAttr ? { [props.itemAttr]: "" } : {})}
        >
          {pattern ? <SearchResult article={article} date={fmtDate(article.createdAt)} pattern={pattern} /> : (
            <>
              <time dateTime={article.createdAt} className="shrink-0 text-sm tabular-nums text-gray-600 dark:text-slate-300">
                {fmtDate(article.createdAt).slice(props.showYear ? 0 : 5)}
              </time>
              <span className="min-w-0 text-base text-gray-600 group-hover:text-gray-800 dark:text-dark dark:group-hover:text-dark-light">
                {article.title}
              </span>
            </>
          )}
        </Link>
      ))}
    </div>
  );
}
