import type { LayoutProps } from "../../utils/getLayoutProps";
import type { FeedArticle } from "../../utils/readerProps";
import { COUNT_LOADING_PLACEHOLDER } from "../../utils/countPlaceholder";
import { getArticlePath } from "../../utils/getArticlePath";
import { useLocale } from "../../utils/localeContext";
import { getTarget } from "../Link/tools";
import PostViewer from "../PostViewer";

export function EntryMetrics({ site, post }: { site: LayoutProps; post: FeedArticle }) {
  const { tf } = useLocale();
  const views = site.showViewCount !== "false";
  const comments = site.enableComment !== "false" && !post.disableComments && !post.private;
  if (!views && !comments) return null;

  const articlePath = getArticlePath(post);
  const href = "/post/" + articlePath;
  return (
    <span className="journal-metrics">
      {views && (
        <span className="journal-metric">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <PostViewer shouldAddViewer={false} id={articlePath} />
        </span>
      )}
      {comments && (
        <a className="journal-metric" href={href + "#vanblog-comment-list"}
          target={getTarget(site.openArticleLinksInNewWindow === "true")}>
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span className="waline-comment-count" data-path={href}>
            {COUNT_LOADING_PLACEHOLDER}
          </span>
          <span className="sr-only">{tf("commentCount", { n: "" })}</span>
        </a>
      )}
    </span>
  );
}
