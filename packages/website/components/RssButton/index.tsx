import { useState, useEffect } from "react";
import CopyToClipboard from "react-copy-to-clipboard";
import toast from "react-hot-toast";
import RssLogo from "../RssLogo";
import {
  HEADER_ACTION_LABELS,
  ICON_ACTION_BUTTON_CLASS,
} from "../NavBar/a11y";

import { useLocale } from "../../utils/localeContext";

export default function (props: { showAdminButton: boolean }) {
  const { locale, t } = useLocale();
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl(`${location.protocol}//${location.host}/feed.xml`);
  }, [setUrl]);
  return (
    <CopyToClipboard
      text={url}
      onCopy={() => {
        toast.success(t("rssCopied"), {
          className: "toast",
        });
      }}
    >
      <button
        type="button"
        title={locale === "zh-CN" ? HEADER_ACTION_LABELS.rss : t("rss")}
        aria-label={locale === "zh-CN" ? HEADER_ACTION_LABELS.rss : t("rss")}
        className={`${ICON_ACTION_BUTTON_CLASS} nav-rss flex items-center justify-center cursor-pointer hover:scale-125 transform transition-all ${
          props.showAdminButton
            ? "mr-4 md:mr-6 lg:mr-2 "
            : "mr-4 md:mr-4 lg:mr-4"
        }`}
      >
        <span className="dark:text-dark text-gray-600" aria-hidden="true">
          <RssLogo size={20} />
        </span>
      </button>
    </CopyToClipboard>
  );
}
