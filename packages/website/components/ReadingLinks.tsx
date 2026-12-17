import { useEffect, useState } from "react";
import { useLocale } from "../utils/localeContext";
import { getArticlePath } from "../utils/getArticlePath";

export type ReadingPost = {
  id: number;
  title: string;
  series?: string;
  chapter?: number;
  tags?: string[];
  category: string;
  pathname?: string;
  viewer?: number;
};
export function chapters(posts: ReadingPost[], series: string) {
  return posts
    .filter((p) => p.series === series)
    .sort((a, b) => (a.chapter || 0) - (b.chapter || 0) || a.id - b.id);
}
export function related(posts: ReadingPost[], current: ReadingPost) {
  const tags = new Set(current.tags || []);
  return posts
    .filter(
      (p) =>
        p.id !== current.id &&
        (!current.series || current.series !== p.series) &&
        (p.category === current.category || p.tags?.some((t) => tags.has(t))),
    )
    .sort((a, b) => (b.viewer || 0) - (a.viewer || 0))
    .slice(0, 3);
}
export function ChapterList({ items, id }: { items: ReadingPost[]; id?: number }) {
  return (
    <ol className="my-2 space-y-2 list-decimal pl-6">
      {items.map((p) => (
        <li key={p.id}>
          {p.id === id ? (
            <strong aria-current="page">{p.title}</strong>
          ) : (
            <a className="hover:underline" href={"/post/" + getArticlePath(p)}>
              {p.title}
            </a>
          )}
        </li>
      ))}
    </ol>
  );
}

export function useReadingIndex(id?: number) {
  const [posts, setPosts] = useState<ReadingPost[]>([]);
  useEffect(() => {
    if (!id) return;
    const ctrl = new AbortController();
    fetch("/api/public/reading", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((r) => {
        if (Array.isArray(r.data)) setPosts(r.data);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [id]);
  return posts;
}

export function ReadingLinks({ id, posts }: { id: number; posts: ReadingPost[] }) {
  const { locale } = useLocale();
  const current = posts.find((p) => p.id === id);
  if (!current) return null;
  const items = related(posts, current);
  const ordered = current.series ? chapters(posts, current.series) : [];
  const index = ordered.findIndex((p) => p.id === id);
  const prev = ordered[index - 1],
    next = ordered[index + 1];
  if (!current.series && !items.length) return null;
  return (
    <aside
      data-reading-links
      className="my-6 px-5 py-4 rounded-xl bg-white dark:bg-dark text-sm break-words"
    >
      {current.series && (
        <details open>
          <summary className="cursor-pointer font-semibold">{current.series}</summary>
          <ChapterList items={ordered} id={id} />
          <div className="flex flex-wrap gap-3 my-3">
            {prev && (
              <a rel="prev" href={"/post/" + getArticlePath(prev)}>
                ← {prev.title}
              </a>
            )}
            {next && (
              <a rel="next" href={"/post/" + getArticlePath(next)}>
                {next.title} →
              </a>
            )}
          </div>
          <a className="underline" href="/series">
            {locale === "en" ? "All series" : locale === "zh-TW" ? "全部專欄" : "全部专栏"}
          </a>
        </details>
      )}
      {!!items.length && (
        <>
          <h2 className="font-semibold mt-4">
            {locale === "en" ? "Related posts" : locale === "zh-TW" ? "相關文章" : "相关文章"}
          </h2>
          <ChapterList items={items} />
        </>
      )}
    </aside>
  );
}
