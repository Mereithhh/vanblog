import { defaultMenu, MenuItem, PublicMetaProp } from "../api/getAllData";
import dayjs from "dayjs";
import { AuthorCardProps } from "../components/AuthorCard";
import { sanitizeArticlesPerPage } from "./articlesPerPage";
import { isDefaultExpandAllCategories } from "./categoryExpand";
import { normalizeGaAnalysisId } from "../components/gaAnalysis/load";
import {
  DEFAULT_ABOUT_TITLE,
  DEFAULT_FRIEND_LINK_APPLY_CONTENT,
  DEFAULT_FRIEND_LINK_INTRO,
  resolvePageCopy,
} from "./pageCopy";
export const motionHeaders = ["harbor", "arc", "vinyl", "orbit", "metro", "letters"] as const;
export function motionHeader(header?: string) {
  return motionHeaders.find(name => name === header) || "harbor";
}

export interface ThemeLayoutBlueprint {
  shell: "classic" | "studio" | "fluid" | "next-rail" | "cactus" | "bento" | "academic" | "motion" | "gallery";
  header?: string;
  heroGradient?: string;
  heroDarkGradient?: string;
  heroTagline?: string;
  cardColumns?: 1 | 2 | 3;
  authorSidebar?: boolean;
  railBg?: string;
  terminalPrompt?: boolean;
  brutalist?: boolean;
}

export interface LayoutProps {
  description: string;
  ipcNumber: string;
  since: string;
  timeZone?: string;
  ipcHref: string;
  // 公安备案
  gaBeianNumber: string;
  gaBeianUrl: string;
  gaBeianLogoUrl: string;
  copyrightAggreement: string;
  logo: string;
  categories: string[];
  favicon: string;
  siteName: string;
  siteDesc: string;
  baiduAnalysisID: string;
  gaAnalysisID: string;
  logoDark: string;
  version: string;
  menus: MenuItem[];
  showSubMenu: "true" | "false";
  showAdminButton: "true" | "false";
  showFriends: "true" | "false";
  headerLeftContent: "siteLogo" | "siteName";
  enableComment: "true" | "false";
  defaultTheme: "auto" | "dark" | "light";
  enableCustomizing: "true" | "false";
  showDonateButton: "true" | "false";
  showCopyRight: "true" | "false";
  showRSS: "true" | "false";
  showExpirationReminder: "true" | "false";
  openArticleLinksInNewWindow: "true" | "false";
  showEditButton: "true" | "false";
  subMenuOffset: number;
  articlesPerPage: number;
  defaultExpandAllCategories: "true" | "false";
  friendLinkIntro: string;
  friendLinkApplyContent: string;
  aboutTitle: string;
  customCss?: string;
  customScript?: string;
  customHtml?: string;
  customHead?: HeadTag[];
  articleWidgets?: import("../components/ArticleWidgets").WidgetOptions;
  activeThemeId?: string;
  disableMotion?: boolean;
  activeThemeLayout?: ThemeLayoutBlueprint;
  research?: Partial<Record<"affiliation" | "publications" | "projects" | "cvUrl" | "scholarUrl", string>>;
  activeThemeCss?: string;
  activeThemeHead?: string;
  activeThemeScript?: string;
  headlessCmsMode?: boolean;
  externalFrontendUrl?: string;
  pluginHeadHtml?: string[];
  pluginBodyEndHtml?: string[];
  siteLanguage?: string;
  expirationDays?: number;
  showViewCount?: "true" | "false";
  demo?: boolean;
  baseUrl?: string;
  author?: string;
  socials?: Array<{ type?: string; value?: string }>;
}

export interface HeadTag {
  name: string;
  props: Record<string, string>;
  content: string;
}

export function getLayoutProps(data: PublicMetaProp): LayoutProps {
  // Public meta always includes siteInfo as an object; fields may be sparse.
  const siteInfo = data.meta.siteInfo;
  const showSubMenu =
    Boolean(data.meta.categories.length) && siteInfo.showSubMenu == "true";
  let headerLeftContent: "siteLogo" | "siteName" = "siteName";
  if (siteInfo.siteLogo && siteInfo.headerLeftContent == "siteLogo") {
    headerLeftContent = "siteLogo";
  }
  let showAdminButton: "true" | "false" = "true";
  if (siteInfo.showAdminButton && siteInfo.showAdminButton == "false") {
    showAdminButton = "false";
  }
  let showFriends: "true" | "false" = "true";
  if (siteInfo.showFriends == "false") {
    showFriends = "false";
  }
  const customSetting: any = { enableCustomizing: "true" };
  if (siteInfo.enableCustomizing && siteInfo.enableCustomizing == "false") {
    customSetting.enableCustomizing = "false";
  }
  if (data?.layout?.css) {
    customSetting.customCss = data?.layout?.css;
  }
  if (data?.layout?.html) {
    customSetting.customHtml = data?.layout?.html;
  }
  if (data?.layout?.head) {
    customSetting.customHead = data?.layout?.head;
  }
  if (data?.layout?.script) {
    customSetting.customScript = data?.layout?.script;
  }
  let showDonateButton = "true";
  let showCopyRight = "true";
  if (siteInfo.showCopyRight == "false") {
    showCopyRight = "false";
  }
  if (siteInfo.showDonateButton == "false") {
    showDonateButton = "false";
  }
  let showRSS: "true" | "false" = "true";
  if (siteInfo.showRSS && siteInfo.showRSS == "false") {
    showRSS = "false";
  }
  let showExpirationReminder: "true" | "false" = "true";
  if (
    siteInfo.showExpirationReminder &&
    siteInfo.showExpirationReminder == "false"
  ) {
    showExpirationReminder = "false";
  }
  let showEditButton: "true" | "false" = "true";
  if (siteInfo.showEditButton && siteInfo.showEditButton == "false") {
    showEditButton = "false";
  }
  let openArticleLinksInNewWindow: "true" | "false" = "false";
  if (
    siteInfo.openArticleLinksInNewWindow &&
    siteInfo.openArticleLinksInNewWindow == "true"
  ) {
    openArticleLinksInNewWindow = "true";
  }
  const defaultExpandAllCategories: "true" | "false" = isDefaultExpandAllCategories(
    siteInfo.defaultExpandAllCategories
  )
    ? "true"
    : "false";

  return {
    showFriends,
    version: data?.version || "dev",
    subMenuOffset: siteInfo.subMenuOffset || 0,
    showAdminButton,
    headerLeftContent,
    copyrightAggreement: siteInfo.copyrightAggreement || "BY-NC-SA",
    ipcHref: siteInfo.beianUrl || "",
    ipcNumber: siteInfo.beianNumber || "",
    gaBeianNumber: siteInfo.gaBeianNumber || "",
    gaBeianLogoUrl: siteInfo.gaBeianLogoUrl || "",
    gaBeianUrl: siteInfo.gaBeianUrl || "",
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    since: siteInfo.since || dayjs().toISOString(),
    logo: siteInfo.siteLogo || "",
    favicon: siteInfo.favicon,
    siteName: siteInfo.siteName,
    siteDesc: siteInfo.siteDesc,
    baiduAnalysisID: siteInfo.baiduAnalysisId || "",
    gaAnalysisID: normalizeGaAnalysisId(siteInfo.gaAnalysisId),
    logoDark: siteInfo.siteLogoDark || "",
    showExpirationReminder: showExpirationReminder,
    description: siteInfo.siteDesc || "",
    menus: data?.menus || defaultMenu,
    categories: data.meta.categories,
    showSubMenu: showSubMenu ? "true" : "false",
    enableComment: siteInfo.enableComment || "true",
    defaultTheme: siteInfo.defaultTheme || "auto",
    openArticleLinksInNewWindow,
    defaultExpandAllCategories,
    showCopyRight,
    showDonateButton,
    showRSS,
    showEditButton,
    articlesPerPage: sanitizeArticlesPerPage(siteInfo.articlesPerPage),
    friendLinkIntro: resolvePageCopy(
      siteInfo.friendLinkIntro,
      DEFAULT_FRIEND_LINK_INTRO
    ),
    friendLinkApplyContent: resolvePageCopy(
      siteInfo.friendLinkApplyContent,
      DEFAULT_FRIEND_LINK_APPLY_CONTENT
    ),
    aboutTitle: resolvePageCopy(siteInfo.aboutTitle, DEFAULT_ABOUT_TITLE),
    articleWidgets: data.activeTheme?.config || {},
    activeThemeId: data.activeTheme?.themeId || "default",
    ...(data.activeTheme?.config?.motion === false ? { disableMotion: true } : {}),
    activeThemeLayout: data.activeTheme?.layout || { shell: "classic" },
    ...(data.activeTheme?.layout?.shell === "academic"
      ? { research: data.activeTheme.config || {} } : {}),
    activeThemeCss: data.activeTheme?.compiledCss || "",
    activeThemeHead: data.activeTheme?.customHead || "",
    activeThemeScript: data.activeTheme?.customScript || "",
    headlessCmsMode: Boolean((data as any)?.cmsMode?.headlessCmsMode),
    externalFrontendUrl: (data as any)?.cmsMode?.externalFrontendUrl || "",
    pluginHeadHtml: (data as any)?.pluginSlots?.head || [],
    pluginBodyEndHtml: (data as any)?.pluginSlots?.bodyEnd || [],
    siteLanguage: (siteInfo as any).siteLanguage || "zh-CN",
    expirationDays: Number((siteInfo as any).expirationDays) || 30,
    showViewCount: siteInfo.showViewCount === "false" ? "false" : "true",
    demo: Boolean(data.demo),
    baseUrl: (siteInfo as any).baseUrl || "",
    author: siteInfo.author || "",
    socials: Array.isArray(data?.meta?.socials) ? data.meta.socials : [],
    ...customSetting,
  };
}

export function getAuthorCardProps(data: PublicMetaProp): AuthorCardProps {
  const siteInfo = data.meta.siteInfo;
  const showSubMenu =
    Boolean(data.meta.categories.length) && siteInfo.showSubMenu == "true";
  let showRSS: "true" | "false" = "true";
  if (siteInfo.showRSS && siteInfo.showRSS == "false") {
    showRSS = "false";
  }
  return {
    postNum: data.totalArticles,
    tagNum: data.tags.length,
    catelogNum: data.meta.categories.length,
    socials: data.meta.socials,
    author: siteInfo.author,
    desc: siteInfo.authorDesc,
    logo: siteInfo.authorLogo,
    themeId: data.activeTheme?.themeId || "default",
    siteLogo: siteInfo.siteLogo || "",
    logoDark: siteInfo.authorLogoDark || "",
    showSubMenu: showSubMenu ? "true" : "false",
    showRSS,
  };
}
