import { useState } from "react";
import toast from "react-hot-toast";
import copy from "copy-to-clipboard";
import { useLocale } from "../../utils/localeContext";

export default function ShareBar(props: { title: string }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  const getUrl = () => (typeof window !== "undefined" ? window.location.href : "");

  const handleCopy = () => {
    const url = getUrl();
    if (!url) return;
    if (!copy(url)) {
      toast.error(t("copyFailed"));
      return;
    }
    setCopied(true);
    toast.success(t("copiedToast"));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    const url = getUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: props.title, url });
        return;
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return;
      }
    }
    handleCopy();
  };

  const openShare = (platform: "x" | "weibo") => {
    const url = encodeURIComponent(getUrl());
    const text = encodeURIComponent(props.title || "");
    const target =
      platform === "x"
        ? `https://twitter.com/intent/tweet?text=${text}&url=${url}`
        : `https://service.weibo.com/share/share.php?title=${text}&url=${url}`;
    window.open(target, "_blank", "noopener,noreferrer,width=640,height=480");
  };

  return (
    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-dark-border flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-dark-400 vanblog-share-bar">
      <span>{t("quickShare")}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={t("copyLink")}
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          {copied ? t("copiedLink") : t("copyLink")}
        </button>
        <button
          type="button"
          onClick={() => openShare("x")}
          aria-label="Share on X"
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          {t("shareX")}
        </button>
        <button
          type="button"
          onClick={() => openShare("weibo")}
          aria-label={t("shareWeibo")}
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          {t("shareWeibo")}
        </button>
        <button
          type="button"
          onClick={handleNativeShare}
          aria-label={t("shareMore")}
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          {t("shareMore")}
        </button>
      </div>
    </div>
  );
}
