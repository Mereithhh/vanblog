import { useEffect, useState } from "react";
import { getArticleViewer } from "../../api/getArticleViewer";
import { useLocale } from "../../utils/localeContext";
import {
  COUNT_UNAVAILABLE,
  type CountValue,
  formatCountDisplay,
  resolveArticleViewer,
} from "../../utils/countPlaceholder";

export default function (props: {
  shouldAddViewer: boolean;
  id: number | string;
}) {
  const [viewer, setViewer] = useState<CountValue>(null);
  const { t } = useLocale();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setViewer(null);
    getArticleViewer(props.id, signal)
      .then((res) => {
        if (signal.aborted) return;
        setViewer(resolveArticleViewer(res, {
          shouldAddViewer: props.shouldAddViewer,
          noViewer: localStorage.getItem("noViewer") === "true",
        }));
      })
      .catch(() => {
        if (!signal.aborted) setViewer(COUNT_UNAVAILABLE);
      });
    return () => controller.abort();
  }, [props.id, props.shouldAddViewer]);

  return (
    <>
      <span className="sr-only">{t("viewsLabel")} </span>
      <span data-article-viewer aria-busy={viewer === null}>
        {formatCountDisplay(viewer)}
      </span>
    </>
  );
}
