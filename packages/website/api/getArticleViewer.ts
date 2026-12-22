import { getReaderJson } from "./getReaderJson";

export const getArticleViewer = async (id: number | string, signal?: AbortSignal) => {
  const { data } = await getReaderJson(`/api/public/article/viewer/${encodeURIComponent(id)}`, signal);
  // A new page has no visit record yet. A malformed response is not a new page.
  if (data !== null && (!Number.isSafeInteger(data?.viewer) || data.viewer < 0)) {
    throw new Error("Invalid view count");
  }
  return data;
};
