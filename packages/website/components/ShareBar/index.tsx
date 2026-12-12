import { useState } from "react";
import toast from "react-hot-toast";
import copy from "copy-to-clipboard";

export default function ShareBar(props: { title: string }) {
  const [copied, setCopied] = useState(false);

  const getUrl = () => (typeof window !== "undefined" ? window.location.href : "");

  const handleCopy = () => {
    const url = getUrl();
    if (!url) return;
    copy(url);
    setCopied(true);
    toast.success("文章链接已复制");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    const url = getUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: props.title, url });
        return;
      } catch {
        // user canceled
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
      <span>快捷分享</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          aria-label="复制文章链接"
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          {copied ? "已复制链接" : "复制链接"}
        </button>
        <button
          type="button"
          onClick={() => openShare("x")}
          aria-label="分享到 X"
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          X
        </button>
        <button
          type="button"
          onClick={() => openShare("weibo")}
          aria-label="分享到微博"
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          微博
        </button>
        <button
          type="button"
          onClick={handleNativeShare}
          aria-label="系统分享"
          className="px-2.5 py-1 rounded border border-gray-200 dark:border-dark-border hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-dark transition"
        >
          更多分享
        </button>
      </div>
    </div>
  );
}
