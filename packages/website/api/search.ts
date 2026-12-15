import type { Article } from "../types/article";

export async function searchArticles(value: string, signal?: AbortSignal): Promise<Article[]> {
  const res = await fetch(`/api/public/search?${new URLSearchParams({ value })}`, { signal });
  if (!res.ok) throw new Error("Search failed");
  const { data } = await res.json();
  if (!Array.isArray(data?.data)) throw new Error("Invalid search response");
  return data.data;
}
