import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ThemedHomeProps } from "./index";
import { getArticlePath } from "../../utils/getArticlePath";
import { getTarget } from "../Link/tools";
import { useLocale } from "../../utils/localeContext";
import { useSiteDate } from "../../utils/siteDate";
import { normalizeArticleCover } from "../../utils/articleCover";
import { EntryMetrics } from "./EntryMetrics";
import { mountGallery } from "./gallery";

const copy = {
  "zh-CN": ["摄影画廊", "上一张", "下一张", "查看完整照片", "关闭", "文章目录", "查看摘要"],
  "zh-TW": ["攝影畫廊", "上一張", "下一張", "查看完整照片", "關閉", "文章目錄", "查看摘要"],
  en: ["Photo journal", "Previous photo", "Next photo", "View full photo", "Close", "All posts", "Show summary"],
};

export function GalleryHome({ layoutProps: site, articles, pageNav }: Omit<ThemedHomeProps, "authorCardProps" | "currPage">) {
  const { locale, t } = useLocale();
  const [gallery, previous, next, expand, close, index, summary] = copy[locale] || copy.en;
  const date = useSiteDate();
  const target = getTarget(site.openArticleLinksInNewWindow === "true");
  const root = useRef<HTMLDivElement>(null);
  const photos = articles.flatMap(post => {
    const src = !post.private && normalizeArticleCover(post.cover);
    return src ? [{ post, src }] : [];
  });
  const pad = (n: number) => String(n).padStart(2, "0");
  useEffect(() => {
    if (root.current) return mountGallery(root.current);
  }, [articles, locale]);

  return (
    <div className="journal photo-journal" ref={root} data-theme-shell="gallery" data-layout-header="gallery">
      {photos.length > 0 && (
        <section className="photo-stage" aria-label={gallery}>
          <div className="photo-strip" tabIndex={photos.length > 1 ? 0 : -1}>
            {photos.map(({ post, src }, i) => (
              <figure key={post.id}>
                <img src={src} loading={i ? "lazy" : "eager"} alt="" draggable={false} />
                <figcaption>
                  <span>{[post.category, date(post.createdAt)].filter(Boolean).join("　/　")}</span>
                  <Link prefetch={false} href={"/post/" + getArticlePath(post)} target={target}>
                    {post.title}<i aria-hidden="true">↗</i>
                  </Link>
                </figcaption>
              </figure>
            ))}
          </div>
          <button type="button" className="photo-expand" aria-label={expand} title={expand}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>
            </svg>
          </button>
          <div className="photo-tools" hidden={photos.length < 2}>
            <button type="button" aria-label={previous} data-by="-1">←</button>
            <output aria-live="polite" aria-atomic="true">{pad(1)} / {pad(photos.length)}</output>
            <button type="button" aria-label={next} data-by="1">→</button>
          </div>
          <dialog aria-label={gallery} className="photo-dialog">
            <button type="button" aria-label={close}>×</button>
            <img alt="" />
          </dialog>
        </section>
      )}
      <div className="photo-index">
        <h2>{index}</h2>
        {!articles.length && <p className="journal-empty">{t("noPosts")}</p>}
        {articles.map(post => {
          const when = date(post.createdAt);
          const excerpt = post.private ? t("privatePost") : post.preview.summary;
          return (
            <article className="journal-entry" key={post.id}>
              <div className="photo-line">
                <time dateTime={when}>{when}</time>
                <h3>
                  {!!post.top && <strong>{t("pinnedPost")}</strong>}
                  <Link href={"/post/" + getArticlePath(post)} target={target}>{post.title}</Link>
                </h3>
                {post.category && <Link className="photo-topic" prefetch={false}
                  href={"/category/" + encodeURIComponent(post.category)}>{post.category}</Link>}
                <EntryMetrics site={site} post={post} />
              </div>
              {(excerpt || !!post.tags?.length) && (
                <details>
                  <summary aria-label={summary} title={summary} />
                  {excerpt && <p>{excerpt}</p>}
                  {!!post.tags?.length && <div className="journal-links">
                    {post.tags.map(tag => <Link prefetch={false} key={tag} href={"/tag/" + encodeURIComponent(tag)}>#{tag}</Link>)}
                  </div>}
                </details>
              )}
            </article>
          );
        })}
      </div>
      {pageNav}
    </div>
  );
}
