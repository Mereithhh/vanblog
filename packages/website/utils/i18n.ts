export type SiteLocale = "zh-CN" | "zh-TW" | "en";

const DICT: Record<SiteLocale, Record<string, string>> = {
  "zh-CN": {
    share: "分享",
    copyLink: "复制链接",
    copied: "链接已复制到剪贴板",
    shareWeibo: "微博",
    shareX: "X / Twitter",
    shareNative: "系统分享",
    comments: "条评论",
    submitComment: "提交评论",
    reply: "回复",
    loading: "加载中...",
  },
  "zh-TW": {
    share: "分享",
    copyLink: "複製連結",
    copied: "連結已複製到剪貼簿",
    shareWeibo: "微博",
    shareX: "X / Twitter",
    shareNative: "系統分享",
    comments: "則評論",
    submitComment: "送出評論",
    reply: "回覆",
    loading: "載入中...",
  },
  en: {
    share: "Share",
    copyLink: "Copy Link",
    copied: "Link copied to clipboard",
    shareWeibo: "Weibo",
    shareX: "X / Twitter",
    shareNative: "Share...",
    comments: "comments",
    submitComment: "Post Comment",
    reply: "Reply",
    loading: "Loading...",
  },
};

export function resolveLocale(lang?: string): SiteLocale {
  if (lang === "en" || lang === "zh-TW") return lang;
  return "zh-CN";
}

export function t(key: string, lang?: string): string {
  const locale = resolveLocale(lang);
  return DICT[locale]?.[key] || DICT["zh-CN"][key] || key;
}
