import { useState } from "react";
import { Article } from "../../types/article";
import TimeLineItem from "../TimeLineItem";
import {
  CATEGORY_COLLAPSE_ALL_LABEL,
  CATEGORY_EXPAND_ALL_LABEL,
  initialCategoryOpenMap,
  setAllCategoryOpen,
} from "../../utils/categoryExpand";
import { useLocale } from "../../utils/localeContext";

export default function CategoryList(props: {
  sortedArticles: Record<string, Article[]>;
  defaultExpandAll: boolean;
  openArticleLinksInNewWindow: boolean;
}) {
  const { t, locale } = useLocale();
  const names = Object.keys(props.sortedArticles);
  const [openByName, setOpenByName] = useState(() =>
    initialCategoryOpenMap(names, props.defaultExpandAll)
  );

  return (
    <div className="flex flex-col mt-2">
      {names.length > 0 && (
        <div className="flex justify-end gap-3 mb-3 text-sm text-gray-600 dark:text-slate-300">
          <button
            type="button"
            data-category-expand-all=""
            className="min-h-9 bg-transparent border-0 px-1 cursor-pointer hover:text-gray-800 dark:hover:text-dark"
            onClick={() => setOpenByName(setAllCategoryOpen(names, true))}
          >
            {locale === "zh-CN" ? CATEGORY_EXPAND_ALL_LABEL : t("expandAll")}
          </button>
          <button
            type="button"
            data-category-collapse-all=""
            className="min-h-9 bg-transparent border-0 px-1 cursor-pointer hover:text-gray-800 dark:hover:text-dark"
            onClick={() => setOpenByName(setAllCategoryOpen(names, false))}
          >
            {locale === "zh-CN" ? CATEGORY_COLLAPSE_ALL_LABEL : t("collapseAll")}
          </button>
        </div>
      )}
      {names.map((key: string) => {
        return (
          <TimeLineItem
            openArticleLinksInNewWindow={props.openArticleLinksInNewWindow}
            defaultOpen={props.defaultExpandAll}
            open={Boolean(openByName[key])}
            onOpenChange={(open) => {
              setOpenByName((current) => ({ ...current, [key]: open }));
            }}
            key={key}
            date={key}
            articles={props.sortedArticles[key]}
            showYear={true}
          ></TimeLineItem>
        );
      })}
    </div>
  );
}
