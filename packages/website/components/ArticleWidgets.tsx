import { useEffect, useState } from "react";
import { useLocale } from "../utils/localeContext";
import { getArticlePath } from "../utils/getArticlePath";
import type { ReadingPost } from "./ReadingLinks";

export interface WidgetOptions {
  recentPosts?: boolean;
  recentComments?: boolean;
  widgetTitle?: string;
  widgetText?: string;
  widgetLink?: string;
  adPosition?: "sidebar" | "footer" | "off";
  adTitle?: string;
  adLink?: string;
  adImage?: string;
}
const text = (input: unknown, size = 100) =>
  typeof input === "string" ? input.trim().slice(0, size) : "";
export function widgetUrl(value: unknown) {
  const link = text(value, 1024);
  if (!/^(https?:\/\/|\/(?!\/))/i.test(link) || /[\\\s\u0000-\u001f]/.test(link)) return "";
  try {
    const url = new URL(link, "https://vanblog.invalid");
    return url.username || url.password ? "" : link;
  } catch {
    return "";
  }
}
export function hasWidgets(o: WidgetOptions) {
  return Boolean(
    o.recentPosts === true ||
    o.recentComments === true ||
    text(o.widgetText) ||
    (o.adPosition === "sidebar" && widgetUrl(o.adLink) && text(o.adTitle)),
  );
}

export function Sponsored({ options: o }: { options: WidgetOptions }) {
  const { locale } = useLocale();
  const href = widgetUrl(o.adLink),
    image = widgetUrl(o.adImage);
  if (!href || !text(o.adTitle)) return null;
  return (
    <aside
      className="my-4 rounded-lg bg-white dark:bg-dark p-4 text-sm break-words"
      data-ad={o.adPosition}
    >
      <div className="mb-2 text-xs opacity-75">
        {locale === "en" ? "Advertisement" : locale === "zh-TW" ? "廣告" : "广告"}
      </div>
      <a
        href={href}
        target="_blank"
        rel="sponsored nofollow noopener noreferrer"
        className="hover:underline"
      >
        {image && (
          <img
            src={image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-auto mb-2 rounded"
          />
        )}
        {text(o.adTitle)}
      </a>
    </aside>
  );
}

interface CommentRow {
  id: number;
  url: string;
  nick: string;
  rawComment: string;
}
export function ArticleWidgets({
  options: o,
  id,
  posts,
}: {
  options: WidgetOptions;
  id: number;
  posts: ReadingPost[];
}) {
  const { locale } = useLocale();
  const [comments, setComments] = useState<CommentRow[]>([]);
  useEffect(() => {
    if (!o.recentComments) return;
    const media = window.matchMedia("(min-width:1024px)");
    const ctrl = new AbortController();
    const load = () => {
      if (!media.matches) return;
      media.removeEventListener("change", load);
      fetch("/api/public/reading/comments", { signal: ctrl.signal })
        .then((r) => r.json())
        .then(({ data }) => {
          if (Array.isArray(data)) setComments(data);
        })
        .catch(() => {});
    };
    media.addEventListener("change", load);
    load();
    return () => {
      ctrl.abort();
      media.removeEventListener("change", load);
    };
  }, [o.recentComments, id]);
  const link = widgetUrl(o.widgetLink);
  const latest = posts.filter((p) => p.id !== id).slice(0, 5);
  const visible = comments.filter((c) => text(c.rawComment) && widgetUrl(c.url));
  if (
    !hasWidgets({
      ...o,
      recentPosts: o.recentPosts && latest.length > 0,
      recentComments: o.recentComments && visible.length > 0,
    })
  )
    return null;
  const panel = "mb-4 p-4 rounded-lg bg-white dark:bg-dark space-y-2";
  return (
    <div data-article-widgets className="text-sm break-words">
      {o.recentPosts && latest.length > 0 && (
        <section className={panel}>
          <h2 className="font-semibold">{locale === "en" ? "Recent posts" : "最近文章"}</h2>
          {latest.map((p) => (
            <a className="block hover:underline" key={p.id} href={"/post/" + getArticlePath(p)}>
              {p.title}
            </a>
          ))}
        </section>
      )}
      {o.recentComments && visible.length > 0 && (
        <section className={panel}>
          <h2 className="font-semibold">
            {locale === "en" ? "Recent comments" : locale === "zh-TW" ? "最近留言" : "最近评论"}
          </h2>
          {visible.map((c) => (
            <a className="block hover:underline" key={c.id} href={c.url}>
              <strong>{text(c.nick, 32)}</strong> {text(c.rawComment, 72)}
            </a>
          ))}
        </section>
      )}
      {text(o.widgetText) && (
        <section className={panel}>
          {text(o.widgetTitle) && <h2 className="font-semibold">{text(o.widgetTitle)}</h2>}
          <div className="whitespace-pre-wrap">
            {link ? (
              <a className="hover:underline" href={link}>
                {text(o.widgetText, 500)}
              </a>
            ) : (
              text(o.widgetText, 500)
            )}
          </div>
        </section>
      )}
      {o.adPosition === "sidebar" && <Sponsored options={o} />}
    </div>
  );
}
