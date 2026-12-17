import { compileMarkdown, compileReading, type ReaderHtml } from "../components/Markdown/compile";
import { getTarget } from "../components/Link/tools";
import { isStudioFeed } from "../components/NavBar/EditionHeader";
import type { Article } from "../types/article";
import { articleOverviewMarkdown } from "./articleExcerpt";
import { getArticlePath } from "./getArticlePath";
import type { LayoutProps } from "./getLayoutProps";
import { resolveLocale } from "./i18n";
import { buildArticleJsonLd } from "./seoJsonLd";
import { articleSummary, studioExcerpt } from "./summary";

export type FeedArticle = Omit<Article, "content"> & {
  preview: { html?: ReaderHtml; summary?: string };
};

// Keep raw Markdown in the CMS. The browser only needs what the selected theme displays.
export function prepareFeed(articles: Article[], site: LayoutProps, page: number): FeedArticle[] {
  const locale = resolveLocale(site.siteLanguage);
  const shell = site.activeThemeLayout?.shell || "classic";
  const feed = isStudioFeed(site.activeThemeLayout);
  const target = getTarget(site.openArticleLinksInNewWindow === "true");
  return articles.map(({ content = "", ...article }, index) => {
    if (article.private) return { ...article, preview: {} };
    if (shell === "classic") {
      const html = compileMarkdown(articleOverviewMarkdown(content), locale);
      return { ...article, preview: { html } };
    }
    const excerpt = feed && studioExcerpt(content);
    if (excerpt) {
      const href = "/post/" + getArticlePath(article);
      return { ...article, preview: { html: compileMarkdown(excerpt, locale, { href, target }) } };
    }
    const lead = !feed && page === 1 && index === 0 && (shell === "studio" || shell === "bento");
    const limit = shell === "academic" ? 180 : shell === "next-rail" ? 260 : lead ? 175 : 120;
    return { ...article, preview: { summary: articleSummary(content, limit) } };
  });
}

export function preparePost(source: Article, site: LayoutProps, author: string) {
  const { content = "", ...article } = source;
  if (article.private) return { article, reading: null, articleJsonLd: null };
  return {
    article,
    reading: compileReading(content, resolveLocale(site.siteLanguage)),
    articleJsonLd: buildArticleJsonLd({
      ...article, content, author, slug: getArticlePath(article),
      siteName: site.siteName, siteUrl: site.baseUrl, siteLanguage: site.siteLanguage,
    }),
  };
}
