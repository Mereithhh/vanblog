import { api } from './api';
import { conflictFree, markConflicts, type Plan } from './migration';

export async function compareLibrary(plan: Plan) {
  const published = await api.getArticles({ page: 1, pageSize: -1 });
  if (published.statusCode !== 200 || !Array.isArray(published.data?.articles))
    throw Error('library');
  const drafts = [];
  for (let page = 1; ; page++) {
    const r = await api.getDrafts({ page, pageSize: 100 });
    if (r.statusCode !== 200 || !Array.isArray(r.data?.drafts) || !Number.isInteger(r.data.total))
      throw Error('library');
    drafts.push(...r.data.drafts);
    if (drafts.length >= r.data.total) break;
    if (!r.data.drafts.length) throw Error('library');
  }
  markConflicts(plan.drafts, published.data.articles, drafts);
}
export type Result = { id?: number; error?: string; pathname?: string };
export async function saveRow(
  plan: Plan,
  index: number,
  uploaded: Map<string, string>,
): Promise<Result> {
  const row = plan.drafts[index];
  for (const key of row.images) {
    if (uploaded.has(key)) continue;
    const r = await api.uploadImg(
      new File([new Uint8Array(plan.files[key])], key.split('/').pop()!),
    );
    if (r.statusCode !== 200 || !r.data?.src) throw Error(key);
    uploaded.set(key, r.data.src);
  }
  const draft = conflictFree(row, uploaded);
  const res = await api.createDraft(draft);
  if (res.statusCode !== 200 || !res.data?.id) throw Error(res.message || row.title);
  return { id: res.data.id, pathname: draft.pathname };
}
export function downloadReport(plan: Plan, results: Map<number, Result>) {
  const rows = plan.drafts.map((r, i) => {
    const result = results.get(i);
    return {
      source: r.source,
      title: r.title,
      status: result?.id ? 'saved' : result?.error ? 'failed' : 'skipped',
      draftId: result?.id,
      proposedPath: result?.pathname ? '/post/' + encodeURIComponent(result.pathname) : undefined,
      issues: r.issues,
      missing: [...r.missing],
      error: result?.error,
    };
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ format: plan.format, excluded: plan.skipped, rows }, null, 2)], {
      type: 'application/json',
    }),
  );
  a.download = 'vanblog-migration.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
