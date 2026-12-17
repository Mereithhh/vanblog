import { useState, useEffect } from "react";
import { useLocale } from "../utils/localeContext";

type Item = { name: string; parentName: string };
export default function CategoryBranches({ current }: { current?: string }) {
  const { t } = useLocale();
  const [list, setList] = useState<Item[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/public/category-tree", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((r) => {
        if (Array.isArray(r.data)) setList(r.data);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  const categories = new Map(list.map((c) => [c.name, c]));
  const parent = current ? categories.get(current)?.parentName : null;
  const children = list.filter((c) => (current ? c.parentName === current : !c.parentName));
  if (!list.some((c) => c.parentName) || (!children.length && !parent)) return null;
  return (
    <nav aria-label={t("categories")} className="flex flex-wrap gap-3 py-3 text-sm">
      {parent && (
        <a className="underline" href={"/category/" + encodeURIComponent(parent)}>
          ↑ {parent}
        </a>
      )}
      {children.map((child) => (
        <a
          key={child.name}
          className="rounded-lg border px-3 py-1"
          href={"/category/" + encodeURIComponent(child.name)}
        >
          {child.name} →
        </a>
      ))}
    </nav>
  );
}
