import { useSiteDate } from "../../utils/siteDate";
import Link from "next/link";

import { getTarget } from "../Link/tools";
import { type Article } from "../../types/article";
import { getArticlePath } from "../../utils/getArticlePath";

export default function ArticleList(props: {
  articles: Article[];
  showYear?: boolean;
  openArticleLinksInNewWindow: boolean;
  onClick?: () => void;
  /** Optional data-* attr on each result <a>, used by the search dialog. */
  itemAttr?: string;
}) {
  const fmtDate = useSiteDate();
  return (
    <div className="space-y-2" onClick={props.onClick}>
      {props.articles.map((article) => (
        <Link
          href={`/post/${getArticlePath(article)}`}
          key={article.id}
          target={getTarget(props.openArticleLinksInNewWindow)}
          {...(props.itemAttr ? { [props.itemAttr]: "" } : {})}
        >
          <div className="dark:border-dark-2 dark:hover:border-nav-dark-light flex items-center border-b pb-1 border-dashed cursor-pointer group border-gray-200 hover:border-gray-400 ">
            <div className="text-gray-400 flex-grow-0 flex-shrink-0 text-sm  group-hover:text-gray-600 dark:text-dark-400 dark:group-hover:text-dark-light">
              {fmtDate(article.createdAt).slice(props.showYear ? 0 : 5)}
            </div>
            <div className="ml-2 md:ml-4 text-base flex-grow flex-shrink overflow-hidden text-gray-600 group-hover:text-gray-800 dark:text-dark dark:group-hover:text-dark">
              {article.title}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
