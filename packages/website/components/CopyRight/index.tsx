import { useEffect, useMemo, useState } from "react";
import CopyToClipboard from "react-copy-to-clipboard";
import toast from "react-hot-toast";
import { useLocale } from "../../utils/localeContext";
import { articleUrl } from "../../utils/articleUrl";

export default function (props: {
  author: string;
  id: number | string;
  showDonate: boolean;
  copyrightAggreement: string;
  customCopyRight: string | null;
}) {
  const { t, tf } = useLocale();
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl(articleUrl(location));
  }, [props.id]);
  const label = useMemo(() => {
    try {
      return decodeURI(url);
    } catch {
      return url;
    }
  }, [url]);

  const text = useMemo(() => {
    if (props.customCopyRight) return props.customCopyRight;
    return tf("copyrightDefault", { agreement: props.copyrightAggreement });
  }, [props.customCopyRight, props.copyrightAggreement, tf]);

  return (
    <dl className={"article-credit" + (props.showDonate ? "" : " mt-8")}>
      <dt>{t("authorLabel")}</dt>
      <dd>{props.author}</dd>
      <dt>{t("linkLabel")}</dt>
      <dd>
        <CopyToClipboard
          text={url}
          onCopy={(_text, success) => {
            if (success) toast.success(t("copySuccess"), { className: "toast" });
            else toast.error(t("copyFailed"));
          }}
        >
          <button type="button" title={t("copyLink")} aria-label={t("copyLink") + " " + label}>
            {label}
          </button>
        </CopyToClipboard>
      </dd>
      <dt>{t("copyrightLabel")}</dt>
      <dd>{text}</dd>
    </dl>
  );
}
