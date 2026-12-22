import { useSiteDate } from "../../utils/siteDate";
import { ResilientImage } from "../ImageBox/ResilientImage";
import Link from "next/link";
import { useLocale } from "../../utils/localeContext";
import { getArticlePath } from "../../utils/getArticlePath";
import { getSocialHref, getSocialLabel, isQrSocialType, visibleSocials } from "../../utils/social";
import { getTarget } from "../Link/tools";
import { EntryMetrics } from "./EntryMetrics";
import type { ThemedHomeProps } from "./index";

function categories(input: unknown, fallback: string) {
  const names = typeof input === "string" && input.trim() ? input : fallback;
  return new Set(
    names
      .split(/[,，、]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}
function profileLink(url: unknown) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  return /^(https?:\/\/|\/(?![/\\])|mailto:)/i.test(trimmed) ? trimmed : "";
}

export function AcademicHome({
  layoutProps: site,
  authorCardProps: author,
  articles,
  pageNav,
}: ThemedHomeProps) {
  const { t } = useLocale();
  const fmtDate = useSiteDate();
  const config = site.research || {};
  const papers = categories(config.publications, "论文,論文,Paper,Papers,Publications");
  const projects = categories(config.projects, "项目,項目,專案,Project,Projects");
  const groups = { publications: [], projects: [], researchNotes: [] } as Record<
    string,
    typeof articles
  >;
  for (const post of articles) {
    const category = (post.category || "").trim().toLowerCase();
    const group = papers.has(category)
      ? "publications"
      : projects.has(category)
        ? "projects"
        : "researchNotes";
    groups[group].push(post);
  }
  const sections = Object.entries(groups).filter(([, posts]) => posts.length);
  const name = author.author || site.siteName;
  const affiliation = typeof config.affiliation === "string" ? config.affiliation : "";
  const links = [
    { label: t("curriculumVitae"), href: profileLink(config.cvUrl) },
    { label: t("researchProfile"), href: profileLink(config.scholarUrl) },
    ...visibleSocials(author.socials)
      .filter((item) => !isQrSocialType(item.type))
      .map((item) => ({ label: getSocialLabel(item), href: profileLink(getSocialHref(item)) })),
  ].filter((item) => item.href);
  return (
    <div className="journal research" data-theme-shell="academic">
      <aside className="research-bio">
        <ResilientImage
          src={author.logo} alt="" width="132" height="132"
          fallback={<div className="research-monogram" aria-hidden="true">{Array.from(name || "")[0]}</div>}
        />
        <h1>{name}</h1>
        {affiliation && <strong>{affiliation}</strong>}
        {(author.desc || site.siteDesc) && <p>{author.desc || site.siteDesc}</p>}
        <div className="research-links">
          {links.map(({ href, label }, index) => (
            <a key={index} href={href}>
              {label} ↗
            </a>
          ))}
          <Link prefetch={false} href="/about">{t("about")} →</Link>
        </div>
      </aside>
      <div className="research-work">
        {sections.length > 1 && (
          <nav aria-label={t("toc")} className="research-index">
            {sections.map(([key, posts]) => (
              <a key={key} href={"#research-" + key}>{t(key)} <span>{posts.length}</span></a>
            ))}
          </nav>
        )}
        {sections.map(([key, posts]) => (
          <section key={key} data-section={key} id={"research-" + key}>
            <h2>{t(key)}</h2>
            {posts.map((post) => {
              const date = fmtDate(post.createdAt);
              const summary = post.private
                ? t("privatePost")
                : post.preview.summary;
              return (
                <article key={post.id} className="journal-entry">
                  <time dateTime={date || undefined} title={date}>{date.slice(0, 4)}</time>
                  <div>
                    <h3>
                      <Link
                        href={"/post/" + getArticlePath(post)}
                        target={getTarget(site.openArticleLinksInNewWindow === "true")}
                      >
                        {post.title}
                      </Link>
                    </h3>
                    {summary && <p>{summary}</p>}
                    <div className="research-meta">
                      {post.category && (
                        <Link prefetch={false} href={"/category/" + encodeURIComponent(post.category)}>
                          {post.category}
                        </Link>
                      )}
                      {!post.private &&
                        (post.tags || []).slice(0, 4).map((tag) => (
                          <Link prefetch={false} key={tag} href={"/tag/" + encodeURIComponent(tag)}>
                            #{tag}
                          </Link>
                        ))}
                      <EntryMetrics site={site} post={post} />
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ))}
        {!articles.length && <p>{t("noPosts")}</p>}
        {pageNav}
      </div>
    </div>
  );
}
