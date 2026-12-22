import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import type { ThemedHomeProps } from "./index";
import { EntryMetrics } from "./EntryMetrics";
import { motionHeader } from "../../utils/getLayoutProps";
import { getArticlePath } from "../../utils/getArticlePath";
import { getTarget } from "../Link/tools";
import { useLocale } from "../../utils/localeContext";
import { useSiteDate } from "../../utils/siteDate";
import { normalizeArticleCover } from "../../utils/articleCover";
import { ResilientImage } from "../ImageBox/ResilientImage";
import { Harbor, Train, Turntable, Letter, Print } from "./MotionArt";
import { mountMotion } from "./motion";

const labels = {
  "zh-CN": ["上一篇", "下一篇", "暂停动效", "继续动效", "选看文章", "本页目录", "选择站点", "收件箱", "转动唱片切换文章"],
  "zh-TW": ["上一篇", "下一篇", "暫停動效", "繼續動效", "選看文章", "本頁目錄", "選擇站點", "收件匣", "轉動唱片切換文章"],
  en: ["Previous post", "Next post", "Pause motion", "Resume motion", "Select post", "Posts on this page", "Choose a stop", "Inbox", "Spin the record to select a post"],
};
const points = [[13, 47], [31, 21], [48, 51], [69, 26], [87, 50], [70, 77], [47, 83], [26, 71]];

export function MotionHome({ layoutProps: site, articles, currPage, pageNav }: Omit<ThemedHomeProps, "authorCardProps">) {
  const { locale, t } = useLocale();
  const fmtDate = useSiteDate();
  const [prev, next, pause, resume, pick, directory, stop, inbox, spin] = labels[locale] || labels.en;
  const variant = motionHeader(site.activeThemeLayout?.header);
  const target = getTarget(site.openArticleLinksInNewWindow === "true");
  const root = useRef<HTMLDivElement>(null);
  const total = articles.length;
  const focused = variant === "orbit" || variant === "arc";
  const number = (i: number) => String((currPage - 1) * (site.articlesPerPage || 10) + i + 1).padStart(2, "0");
  const selector = (i: number) => ({
    disabled: true, type: "button" as const, "data-select": i, "aria-label": pick + " " + number(i),
    "aria-pressed": i === 0, "aria-describedby": "motion-post-" + i,
  });

  useEffect(() => {
    if (root.current) return mountMotion(root.current);
  }, [articles, variant, locale, site.disableMotion]);

  function illustration() {
    switch (variant) {
      case "arc":
        return <div className="film-deck">
          {articles.map((post, i) => {
            const d = total > 2 && i > total / 2 ? i - total : i;
            const z = Math.abs(d);
            const cover = !post.private && normalizeArticleCover(post.cover);
            return <button key={post.id} {...selector(i)} className="motion-print" tabIndex={-1}
              hidden={z > 3} style={{ "--d": d, "--z": z, zIndex: total - z } as CSSProperties}>
              <ResilientImage src={cover || undefined} alt="" draggable={false} loading={z > 2 ? "lazy" : "eager"}
                fallback={<Print seed={post.id} />} />
              <span>{number(i)}<i />{fmtDate(post.createdAt)}</span>
            </button>;
          })}
        </div>;
      case "vinyl": return <Turntable spin={total > 1 ? spin : undefined} />;
      case "orbit":
        return <div className="star-chart">
          <div className="atlas-planet" aria-hidden="true" />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points.slice(0, total).join(" ")} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="atlas-reticle" />
          {articles.map((post, i) => {
            const [x, y] = points[i % points.length];
            return <button key={post.id} {...selector(i)} className="atlas-point" data-point={[x, y].join(",")}
              hidden={i >= points.length} style={{ left: x + "%", top: y + "%" }}>
              <span>{number(i)}</span><small data-subject="">{post.category}</small>
            </button>;
          })}
        </div>;
      case "metro": return <>
        <Train />
        {total > 1 && <div className="metro-line">
          <input type="range" min={0} max={total - 1} defaultValue={0} aria-label={stop} disabled />
          <div aria-hidden="true">
            {articles.map((post, i) => <span key={post.id}>{number(i)}</span>)}
          </div>
        </div>}
      </>;
      case "letters": return <div className="mailbox">
        <div className="mail-heading"><strong>{inbox}</strong><Letter /></div>
        <div className="mail-index">
          {articles.map((post, i) => <button key={post.id} {...selector(i)}>
            <time>{fmtDate(post.createdAt)}</time><span data-subject="">{post.category}</span>
          </button>)}
        </div>
      </div>;
      default: return <Harbor />;
    }
  }

  const posts = (
    <div className="motion-posts">
      {!total && <p className="journal-empty">{t("noPosts")}</p>}
      {articles.map((post, i) => {
        const date = fmtDate(post.createdAt);
        const summary = post.private ? t("privatePost") : post.preview.summary;
        return <article key={post.id} className="journal-entry" data-number={number(i)} data-current={i === 0 || undefined}>
          {variant === "metro" ? <div className="ticket-stub" aria-hidden="true">{number(i)}</div>
            : variant === "letters" ? <div className="mail-stamp" aria-hidden="true">{number(i)}</div>
            : total > 1 && <button {...selector(i)} className="motion-number">{number(i)}</button>}
          <div className="journal-copy">
            <div className="journal-meta">
              {post.top && <strong>{t("pinnedPost")}</strong>}
              {date && <time dateTime={date}>{date}</time>}
              {post.category && <Link prefetch={false} href={"/category/" + encodeURIComponent(post.category)}>{post.category}</Link>}
              <EntryMetrics site={site} post={post} />
            </div>
            <h2 id={"motion-post-" + i}><Link href={"/post/" + getArticlePath(post)} target={target}>{post.title}</Link></h2>
            {summary && <p>{summary}</p>}
            {!!post.tags?.length && <div className="journal-links">
              {post.tags.slice(0, 3).map(tag => <Link prefetch={false} key={tag} href={"/tag/" + encodeURIComponent(tag)}>#{tag}</Link>)}
            </div>}
            {(variant === "letters" || variant === "metro") && (
              <Link className="motion-read" href={"/post/" + getArticlePath(post)} target={target}>{t("readMore")} ↗</Link>
            )}
          </div>
        </article>;
      })}
    </div>
  );

  return (
    <div className="journal motion-journal" data-theme-shell="motion" data-layout-header={variant}
      data-static={site.disableMotion || undefined} ref={root}>
      <div className="motion-layout">
        {total > 0 && <div className="motion-stage">
          {illustration()}
          <div className="motion-controls">
            {total > 1 && <button type="button" data-step="-1" aria-label={prev}>←</button>}
            <div className="motion-selection" aria-live="polite" aria-atomic="true">
              <output>{number(0)}</output>
              <a className="motion-title" target={target} />
              {focused && <p className="motion-excerpt" />}
            </div>
            {total > 1 && <button type="button" data-step="1" aria-label={next}>→</button>}
            <button type="button" data-toggle-motion="" data-pause={pause} data-resume={resume} aria-label={pause}>
              <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M3 2h3v12H3zm7 0h3v12h-3z"/><path d="M3 1v14l12-7z"/>
              </svg>
            </button>
          </div>
        </div>}
        {focused && total ? (
          <details className="motion-directory">
            <summary>{directory} ({total})</summary>
            {posts}
          </details>
        ) : posts}
      </div>
      {pageNav}
    </div>
  );
}
