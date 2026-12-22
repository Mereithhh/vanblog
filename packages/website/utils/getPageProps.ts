import { getPublicMeta } from "../api/getAllData";
import { IndexPageProps } from "../pages/index";
import { TagPageProps } from "../pages/tag";
import { TimeLinePageProps } from "../pages/timeline";
import { CategoryPageProps } from "../pages/category";
import { getAuthorCardProps, getLayoutProps } from "./getLayoutProps";
import { sanitizeArticlesPerPage } from "./articlesPerPage";
import { washArticlesByKey } from "./washArticles";
import { AboutPageProps } from "../pages/about";
import { TagPagesProps } from "../pages/tag/[tag]";
import { PostPagesProps } from "../pages/post/[id]";
import { PagePagesProps } from "../pages/page/[p]";
import { CategoryPagesProps } from "../pages/category/[category]";
import {
  getArticleByIdOrPathname,
  getArticlesByCategory,
  getArticlesByOption,
  getArticlesByTimeLine,
} from "../api/getArticles";
import { LinkPageProps } from "../pages/link";
import { isListedPublicCategory } from "./publicCategories";
import { groupTimelineByYearAndMonth } from "./timelineMonths";
import { Article } from "../types/article";
import { prepareFeed, preparePost } from "./readerProps";

export async function getIndexPageProps(): Promise<IndexPageProps> {
  const data = await getPublicMeta();
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  const pageSize = sanitizeArticlesPerPage(data.meta.siteInfo?.articlesPerPage);
  const { articles } = await getArticlesByOption({
    page: 1,
    pageSize,
  });
  return {
    layoutProps,
    articles: prepareFeed(articles, layoutProps, 1),
    currPage: 1,
    authorCardProps,
  };
}

export async function getTimeLinePageProps(): Promise<TimeLinePageProps> {
  const data = await getPublicMeta();
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  const sortedArticles: Record<string, Article[]> =
    (await getArticlesByTimeLine()) || {};
  const yearGroups = groupTimelineByYearAndMonth(sortedArticles);
  const wordTotal = data.totalWordCount;
  return {
    layoutProps,
    authorCardProps,
    sortedArticles,
    yearGroups,
    wordTotal,
  };
}
export async function getTagPageProps(): Promise<TagPageProps> {
  const data = await getPublicMeta();
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  const tags = data.tags;
  return {
    layoutProps,
    authorCardProps,
    tags,
  };
}
export async function getCategoryPageProps(): Promise<CategoryPageProps> {
  const data = await getPublicMeta();
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  const wordTotal = data.totalWordCount;
  const sortedArticles = await getArticlesByCategory();
  return {
    layoutProps,
    authorCardProps,
    wordTotal,
    sortedArticles,
  };
}
export async function getLinkPageProps(): Promise<LinkPageProps> {
  const data = await getPublicMeta();
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  return {
    layoutProps,
    authorCardProps,
    links: data.meta.links,
  };
}
export async function getAboutPageProps(): Promise<AboutPageProps> {
  const data = await getPublicMeta();
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  const about = data.meta.about;
  let showDonateInfo: "true" | "false" = "true";
  if (data.meta.siteInfo?.showDonateInfo == "false") {
    showDonateInfo = "false";
  }
  let showDonateInAbout: "true" | "false" = "false";

  if (data.meta.siteInfo?.showDonateInAbout == "true") {
    showDonateInAbout = "true";
  }
  if (data.meta.siteInfo?.showDonateButton == "false") {
    showDonateInAbout = "false";
  }
  const payProps = {
    pay: [
      data.meta.siteInfo?.payAliPay || "",
      data.meta.siteInfo?.payWechat || "",
    ],
    payDark: [
      data.meta.siteInfo?.payAliPayDark || "",
      data.meta.siteInfo?.payWechatDark || "",
    ],
  };
  return {
    showDonateInfo,
    layoutProps,
    authorCardProps,
    about,
    donates: data.meta?.rewards || [],
    showDonateInAbout,
    ...payProps,
  };
}
export async function getTagPagesProps(
  currTag: string
): Promise<TagPagesProps | null> {
  const data = await getPublicMeta();
  if (!data.tags.includes(currTag)) return null;
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  const {
    articles: articlesInThisTag,
    total,
    totalWordCount,
  } = await getArticlesByOption({
    page: 1,
    pageSize: -1,
    tags: currTag,
    withWordCount: true,
    toListView: true,
  });
  const wordTotal = totalWordCount || 0;
  const curNum = total;
  const sortedArticles = washArticlesByKey(
    articlesInThisTag,
    (each) => new Date(each.createdAt).getFullYear(),
    false
  );
  return {
    layoutProps,
    authorCardProps,
    currTag,
    sortedArticles,
    curNum,
    wordTotal,
  };
}

export async function getPostPagesProps(
  curId: string
): Promise<PostPagesProps | null> {
  const [data, currArticleProps] = await Promise.all([
    getPublicMeta(), getArticleByIdOrPathname(curId),
  ]);
  if (!currArticleProps) return null;
  const layoutProps = getLayoutProps(data);
  const payProps = {
    pay: [
      data.meta.siteInfo?.payAliPay || "",
      data.meta.siteInfo?.payWechat || "",
    ],
    payDark: [
      data.meta.siteInfo?.payAliPayDark || "",
      data.meta.siteInfo?.payWechatDark || "",
    ],
  };
  const { article } = currArticleProps;
  const author = article?.author || data.meta.siteInfo.author;
  return {
    layoutProps,
    ...currArticleProps,
    ...preparePost(article, layoutProps, author),
    ...payProps,
    author,
    showSubMenu: layoutProps.showSubMenu,
    siteUrl: data.meta.siteInfo?.baseUrl || "",
  };
}
export async function getPagePagesProps(
  curId: string
): Promise<PagePagesProps | null> {
  if (!/^[1-9]\d*$/.test(curId) || !Number.isSafeInteger(Number(curId))) return null;
  const data = await getPublicMeta();
  const layoutProps = getLayoutProps(data);
  const authorCardProps = getAuthorCardProps(data);
  const currPage = Number(curId);
  const pageSize = sanitizeArticlesPerPage(data.meta.siteInfo?.articlesPerPage);
  if (currPage > Math.ceil(data.totalArticles / pageSize)) return null;
  const { articles } = await getArticlesByOption({
    page: currPage,
    pageSize,
  });
  return {
    layoutProps,
    articles: prepareFeed(articles, layoutProps, currPage),
    currPage,
    authorCardProps,
  };
}
export async function getCategoryPagesProps(
  curCategory: string
): Promise<CategoryPagesProps | { notFound: true }> {
  const data = await getPublicMeta();
  if (!isListedPublicCategory(curCategory, data.meta.categories)) {
    return { notFound: true };
  }
  const authorCardProps = getAuthorCardProps(data);
  const layoutProps = getLayoutProps(data);
  const {
    articles: articlesInThisCategory,
    total,
    totalWordCount,
  } = await getArticlesByOption({
    page: 1,
    pageSize: -1,
    category: curCategory,
    withWordCount: true,
    toListView: true,
  });

  const wordTotal = totalWordCount as number;
  const curNum = total;
  const sortedArticles = washArticlesByKey(
    articlesInThisCategory,
    (each) => new Date(each.createdAt).getFullYear(),
    false
  );
  return {
    layoutProps,
    curCategory,
    sortedArticles,
    authorCardProps,
    wordTotal,
    curNum,
  };
}
