import Link from "next/link";
import { useLocale } from "../../utils/localeContext";
import { encodeQuerystring } from "../../utils/encode";
import { getTarget } from "../Link/tools";
import { getArticlePath } from "../../utils/getArticlePath";

export const ARTICLE_TAG_ATTR = "data-article-tag";
export const TAG_ICON_ATTR = "data-tag-icon";

const TAG_ICON_SIZE = 16;

/** Decorative price-tag glyph shown before each article-bottom tag label. */
export function ArticleTagIcon() {
  return (
    <svg
      data-tag-icon
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={TAG_ICON_SIZE}
      height={TAG_ICON_SIZE}
      fill="currentColor"
      className="mr-0.5 flex-shrink-0 fill-current"
    >
      <path d="M21.41 11.58l-9-9A1.99 1.99 0 0010.99 2H4a2 2 0 00-2 2v7c0 .55.22 1.05.59 1.42l9 9a2 2 0 002.83 0l7-7a2 2 0 00-.01-2.84zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z" />
    </svg>
  );
}

export function PostBottom(props: {
  type: "overview" | "article" | "about";
  lock: boolean;
  tags?: string[];
  next?: { id: number; title: string; pathname?: string };
  pre?: { id: number; title: string; pathname?: string };
  openArticleLinksInNewWindow: boolean;
}) {
  const { t } = useLocale();
  if (props.type !== "article" || props.lock) return null;
  const both = !!(props.pre?.id && props.next?.id);
  return (
    <div className="mt-4">
      {props.tags && props.tags.length > 0 && (
        <div className="text-sm flex-wrap text-gray-500 flex justify-center space-x-2 select-none dark:text-dark">
          {props.tags.map((tag) => (
            <div key={`article-tag-${tag}`}>
              <Link
                prefetch={false}
                href={`/tag/${encodeQuerystring(tag)}`}
                target={getTarget(props.openArticleLinksInNewWindow)}
                data-article-tag={tag}
              >
                <div className="inline-flex items-center border-b border-white hover:border-gray-500 dark:border-dark dark:hover:border-gray-300 dark:hover:text-gray-300">
                  <ArticleTagIcon />
                  {tag}
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
      {(props.pre?.id || props.next?.id) ? (
        <>
          <hr className="mt-3 dark:border-hr-dark" />
          <nav aria-label={t("postNavigation")}
            className={`post-neighbors grid gap-x-6 mt-2 ${both ? "sm:grid-cols-2" : ""}`}>
            {[props.pre, props.next].map((article, index) => article?.id ? (
              <Link
                key={index}
                href={`/post/${getArticlePath(article)}`}
                target={getTarget(props.openArticleLinksInNewWindow)}
                className={`min-w-0 py-2 text-gray-700 dark:text-dark ${both && index ? "sm:text-right" : ""}`}
              >
                <span className="block mb-1 text-sm text-gray-600 dark:text-slate-300">
                  {index === 0 ? <><span aria-hidden="true">← </span>{t("previousPost")}</>
                    : <>{t("nextPost")}<span aria-hidden="true"> →</span></>}
                </span>
                <span className="text-[15px] leading-6 font-medium">{article.title}</span>
              </Link>
            ) : null)}
          </nav>
        </>
      ) : null}
    </div>
  );
}
