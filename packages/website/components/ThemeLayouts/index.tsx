import Link from "next/link";
import AuthorCard, { AuthorCardProps } from "../AuthorCard";
import { Article } from "../../types/article";
import { getArticlePath } from "../../utils/getArticlePath";
import { LayoutProps, ThemeLayoutBlueprint } from "../../utils/getLayoutProps";
import { useLocale } from "../../utils/localeContext";

import { normalizeArticleCover } from "../../utils/articleCover";
import { articleSummary, studioExcerpt } from "../../utils/summary";
import Markdown from "../Markdown";
import { getTarget } from "../Link/tools";
import { AcademicHome } from "./AcademicHome";
import { isStudioFeed, resolveHeader } from "../NavBar/EditionHeader";
import { ProfileImage, ResilientImage } from "../ImageBox/ResilientImage";
import SocialCard from "../SocialCard";
import { CoverArt } from "./CoverArt";
import PostViewer from "../PostViewer";
import { COUNT_LOADING_PLACEHOLDER } from "../../utils/countPlaceholder";

import { useSiteDate } from "../../utils/siteDate";

export function HeadlessCmsLanding(props: { option: LayoutProps }) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  return (
    <div
      data-testid="headless-cms-landing"
      className="max-w-2xl mx-auto my-12 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm space-y-5"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono text-emerald-700 dark:text-emerald-300">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span>VANBLOG HEADLESS CMS MODE</span>
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
        {props.option.siteName}
      </h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        {isEn
          ? "This VanBlog instance is running in Headless CMS Mode, serving structured Markdown, JSON APIs, Webhooks, and MCP Server endpoints for external frontends (Hexo, Astro, Next.js)."
          : "当前 VanBlog 实例运行在「纯 Headless CMS 模式」，面向外部前端（Hexo / Astro / Next.js）提供标准 JSON 内容导出 API、Webhook 触发与 MCP Server 能力。"}
      </p>
      <div className="flex flex-wrap gap-2.5 pt-2">
        <a
          href="/admin"
          className="rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 text-xs font-semibold hover:opacity-90 transition"
        >
          {isEn ? "Open Admin Studio →" : "进入管理后台 →"}
        </a>
        {props.option.externalFrontendUrl && (
          <a
            href={props.option.externalFrontendUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            {isEn ? "Visit External Frontend ↗" : "访问外部前台站点 ↗"}
          </a>
        )}
        <a
          href="/api/public/cms/export"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
        >
          /api/public/cms/export
        </a>
        <a
          href="/llms.txt"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
        >
          /llms.txt
        </a>
      </div>
    </div>
  );
}

function StudioIcon({ name }: { name: "date" | "folder" | "arrow" | "pin" }) {
  const paths = {
    date: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18",
    folder: "M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18",
    pin: "m15 3 6 6-2 1-4 4v4l-9-9h4l4-4zM10.5 13.5 4 20",
    arrow: "M4 12h16m-6-6 6 6-6 6",
  };
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export interface ThemedHomeProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  articles: Article[];
  currPage: number;
  pageNav: React.ReactNode;
}

export function ThemedHomeView({ layoutProps: site, authorCardProps: author, articles, currPage, pageNav }: ThemedHomeProps) {
  const { t } = useLocale();
  const fmtDate = useSiteDate();
  const bp: ThemeLayoutBlueprint = site.activeThemeLayout || { shell: "classic" };
  const { shell } = bp;
  if (shell === "academic") return <AcademicHome {...{ layoutProps: site, authorCardProps: author, currPage, articles, pageNav }} />;
  const header = resolveHeader(bp);
  const feed = isStudioFeed(bp);
  const hasMasthead = header !== "classic" && header !== "studio" && header !== "academic";
  const id = site.activeThemeId;
  const categories = site.categories || [];
  const target = getTarget(site.openArticleLinksInNewWindow === "true");
  const profile = (
    <div className="journal-profile">
      {author.logo && <ProfileImage src={author.logo} fallbackSrc={author.siteLogo} name={author.author} size={44} />}
      <div>
        <strong>{author.author}</strong>
        <div className="journal-stats">
          <Link href="/timeline">{author.postNum} {t("posts")}</Link>
          <Link href="/category">{author.catelogNum} {t("categories")}</Link>
          <Link href="/tag">{author.tagNum} {t("tags")}</Link>
        </div>
        {author.socials && author.socials.length > 0 && (
          <div className="journal-socials">
            <SocialCard socials={author.socials} />
          </div>
        )}
      </div>
    </div>
  );
  const topics = categories.length > 0 && (
    <nav aria-label={t("categories")} className="journal-topics">
      {categories.slice(0, 7).map((cat) => (
        <Link key={cat} href={`/category/${encodeURIComponent(cat)}`}>{cat}</Link>
      ))}
      {categories.length > 7 && <Link href="/category">+{categories.length - 7}</Link>}
    </nav>
  );
  const masthead = !hasMasthead && (
    <div className="journal-name">
      {bp.terminalPrompt && <code aria-hidden="true">$ whoami</code>}
      <h1>{site.siteName}</h1>
      {(site.siteDesc || author.desc) && <p>{site.siteDesc || author.desc}</p>}
    </div>
  );

  const post = (art: Article, index: number) => {
    const lead = !feed && currPage === 1 && index === 0 && (shell === "studio" || shell === "bento");
    const cover = !art.private && normalizeArticleCover(art.cover);
    const visual = !!cover || (!bp.brutalist && (shell === "bento" || (lead && header !== "glacier")));
    const articlePath = getArticlePath(art);
    const href = `/post/${articlePath}`;
    const date = fmtDate(art.createdAt);
    const excerpt = feed && !art.private && studioExcerpt(art.content);
    const summary = art.private
      ? t("privatePost")
      : !excerpt && articleSummary(art.content, shell === "next-rail" ? 260 : lead ? 175 : 120);
    const title = <h2><Link href={href} target={target}>{art.title}</Link></h2>;
    const tags = (art.tags || []).slice(0, 3).map(tag =>
      <Link key={tag} href={`/tag/${encodeURIComponent(tag)}`}>#{tag}</Link>
    );
    const number = (currPage - 1) * (site.articlesPerPage || 10) + index + 1;
    return (
      <article key={art.id} className="journal-entry" data-lead={lead || undefined}>
        {feed && !!art.top && (
          <span className="studio-pin" title={t("pinnedPost")}>
            <StudioIcon name="pin" /><span className="sr-only">{t("pinnedPost")}</span>
          </span>
        )}
        {bp.brutalist && <b className="journal-index" aria-hidden="true">{String(number).padStart(2, "0")}</b>}
        {visual && shell !== "cactus" && (
          <Link href={href} target={target} className="journal-cover" tabIndex={-1} aria-hidden="true">
            <ResilientImage src={cover || undefined} alt="" loading={index === 0 ? "eager" : "lazy"}
              fallback={feed ? null : <CoverArt variant={id === "nordic-calm" ? "north" : shell === "bento" ? "tiles" : "orbit"} seed={art.id} />} />
          </Link>
        )}
        <div className="journal-copy">
          {feed && title}
          <div className="journal-meta">
            {!feed && (art.top ? <strong>{t("pinnedPost")}</strong> : lead && <strong>{t("latestPost")}</strong>)}
            {date && <time dateTime={date}>
              {feed && <StudioIcon name="date" />}{date}
            </time>}
            {art.category && <Link href={`/category/${encodeURIComponent(art.category)}`}>
              {feed && <StudioIcon name="folder" />}{art.category}
            </Link>}
            {site.showViewCount !== "false" && (
              <span className="journal-metric">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <PostViewer shouldAddViewer={false} id={articlePath} />
              </span>
            )}
            {site.enableComment !== "false" && (
              <span className="journal-metric">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span className="waline-comment-count" data-path={href}>
                  {COUNT_LOADING_PLACEHOLDER}
                </span>
              </span>
            )}
            {feed && tags.length > 0 && <span className="studio-tags">{tags}</span>}
          </div>
          {!feed && title}
          {excerpt && <div className="studio-excerpt post-content"><Markdown content={excerpt} article={{ href, target }} /></div>}
          {summary && <p>{summary}</p>}
          {shell !== "cactus" && (
            <div className="journal-links">
              {!feed && tags}
              <Link href={href} target={target} className="journal-read">{t("readMore")} {feed ? <StudioIcon name="arrow" /> : "→"}</Link>
            </div>
          )}
        </div>
      </article>
    );
  };

  const stream = (
    <div className="journal-stream">
      {articles.length ? articles.map(post) : <p className="journal-empty">{t("noPosts")}</p>}
    </div>
  );
  const common = { "data-theme-shell": shell, "data-layout-header": header, className: "journal" };
  switch (shell) {
    case "studio":
      if (feed) return (
        <div {...common} className="journal studio-feed">
          <div>{stream}{pageNav}</div>
          <div className="vanblog-sider">
            <AuthorCard studio option={{ ...author, desc: author.desc || site.siteDesc }}>
              {site.siteDesc && author.desc && site.siteDesc !== author.desc && (
                <p className="studio-description">{site.siteDesc}</p>
              )}
              {topics && <div className="studio-categories" data-submenu={site.showSubMenu}>
                <h2><StudioIcon name="folder" />{t("categories")}</h2>
                {topics}
              </div>}
            </AuthorCard>
          </div>
        </div>
      );
      return <div {...common}>
        <div className="journal-mast">{masthead}{profile}</div>
        {topics}{stream}{pageNav}
      </div>;
    case "fluid":
      return <div {...common}>
        {!hasMasthead && <div className="journal-horizon" style={{
          "--sky": bp.heroGradient, "--night": bp.heroDarkGradient || bp.heroGradient,
        } as React.CSSProperties}>
          <CoverArt variant={id === "midnight-ocean" ? "tide" : "north"} seed={0} />
          {masthead}
        </div>}
        <div className="journal-island">{topics}{stream}{pageNav}</div>
      </div>;
    case "next-rail":
      return <div {...common}>
        <aside className="journal-rail">
          {masthead && <div style={{ backgroundColor: bp.railBg || "#18181b" }}>{masthead}</div>}
          {profile}{topics}
        </aside>
        <div>{stream}{pageNav}</div>
      </div>;
    case "cactus":
      return <div {...common} data-terminal={bp.terminalPrompt || undefined}>
        {masthead}{profile}
        {bp.terminalPrompt && <code aria-hidden="true">$ ls -lt ./posts</code>}
        {stream}{pageNav}
      </div>;
    case "bento":
      return <div {...common} data-brutalist={bp.brutalist || undefined}>
        <div className="journal-mast">{masthead}{profile}</div>
        {topics}{stream}{pageNav}
      </div>;
    default:
      return null;
  }
}
