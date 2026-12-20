import { useState } from 'react';
import { useStudio } from '@/lib/studio';
import type { Issue, Plan } from '@/lib/migration';
import type { Result } from '@/lib/migrationSave';
import { Button, Input } from '@/components/ui';
import { Link } from 'react-router-dom';

export function MigrationList({
  plan,
  selected,
  setSelected,
  results,
  busy,
}: {
  plan: Plan;
  selected: Set<number>;
  setSelected: (next: Set<number>) => void;
  results: Map<number, Result>;
  busy: boolean;
}) {
  const { msg: m } = useStudio();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [review, setReview] = useState(false);
  const labels: Record<Issue, string> = {
    duplicate: m('标题重复', '標題重複', 'Same title'),
    collision: m(
      '网址冲突，将移除旧路径',
      '網址衝突，將移除舊路徑',
      'Conflicting slug will be cleared',
    ),
    address: m('原路径不支持', '原路徑不支援', 'Unsupported slug'),
    private: m('私密，发布需新密码', '私密，發佈需新密碼', 'Private · set a new password'),
    draft: m('原站未发布', '原站未發佈', 'Unpublished'),
    partial: m('仅摘要或纯文本', '僅摘要或純文字', 'Summary or plain text only'),
    empty: m('缺少标题或正文', '缺少標題或內文', 'No title or body'),
    format: m('文件头解析失败', '檔頭解析失敗', 'Invalid front matter'),
    missing: m('缺图或相对链接', '缺圖或相對連結', 'Missing image or relative URL'),
    remote: m('外链图片', '外連圖片', 'Linked images'),
    unsupported: m('特殊内容需检查', '特殊內容需檢查', 'Review unsupported content'),
  };
  const filtered = plan.drafts
    .map((row, i) => ({ row, i }))
    .filter(
      ({ row, i }) =>
        (!review || row.issues.length || results.get(i)?.error) &&
        (row.title + ' ' + row.source).toLowerCase().includes(query.trim().toLowerCase()),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 20));
  const current = Math.min(page, pages - 1);
  return (
    <div className="space-y-2">
      <div className="flex gap-2 items-center">
        <Input
          className="min-w-0 flex-1"
          value={query}
          placeholder={m('搜索标题或来源', '搜尋標題或來源', 'Search title or source')}
          onChange={(e) => {
            setPage(0);
            setQuery(e.target.value);
          }}
        />
        <Button
          variant={review ? 'secondary' : 'outline'}
          aria-pressed={review}
          size="sm"
          onClick={() => {
            setReview(!review);
            setPage(0);
          }}
        >
          {m('需检查', '需檢查', 'Needs review')}
        </Button>
      </div>
      <div className="divide-y rounded-lg border">
        {filtered.slice(current * 20, current * 20 + 20).map(({ row, i }) => {
          const d = row.draft,
            result = results.get(i);
          return (
            <div key={i} className="flex gap-3 p-3 items-start">
              <input
                type="checkbox"
                className="mt-1 size-4 shrink-0 accent-primary"
                aria-label={row.title}
                disabled={busy || !!result?.id || row.issues.includes('empty')}
                checked={selected.has(i)}
                onChange={(e) => {
                  const next = new Set(selected);
                  if (e.target.checked) next.add(i);
                  else next.delete(i);
                  setSelected(next);
                }}
              />
              <div className="min-w-0 flex-1 break-words">
                <details>
                  <summary className="cursor-pointer text-sm font-medium">{row.title}</summary>
                  <div className="text-xs leading-5 mt-2 text-muted-foreground">
                    <p className="break-all">{row.source}</p>
                    {d.tags.length > 0 && <p>{d.tags.join(' · ')}</p>}
                    {d.cover && (
                      <p className="break-all">
                        {m('封面', '封面', 'Cover')} · {d.cover}
                      </p>
                    )}
                    <pre className="whitespace-pre-wrap max-h-48 overflow-y-auto my-2 rounded-md bg-muted p-3 text-foreground">
                      {d.content.slice(0, 4000)}
                      {d.content.length > 4000 ? '…' : ''}
                    </pre>
                    {Array.from(row.missing).map((key) => (
                      <div className="break-all" key={key}>
                        {key}
                      </div>
                    ))}
                  </div>
                </details>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[
                    d.category,
                    d.createdAt?.toISOString().slice(0, 10),
                    d.pathname && !row.issues.includes('collision') ? '/post/' + d.pathname : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {row.issues.length > 0 && (
                  <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                    {row.issues.map((i) => labels[i]).join(' · ')}
                  </p>
                )}
                {result?.id && (
                  <Link
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs underline text-primary"
                    to={'/editor?type=draft&id=' + result.id}
                  >
                    {m('查看草稿', '檢視草稿', 'Open draft')} #{result.id}
                  </Link>
                )}
                {result?.error && <div className="text-xs text-destructive">{result.error}</div>}
              </div>
            </div>
          );
        })}
        {!filtered.length && (
          <p className="p-4 text-sm text-muted-foreground">
            {m('没有匹配的文章', '沒有符合的文章', 'No matching posts')}
          </p>
        )}
      </div>
      {pages > 1 && (
        <div className="flex justify-between items-center text-xs">
          <Button
            size="sm"
            variant="outline"
            disabled={!current}
            onClick={() => setPage(current - 1)}
          >
            {m('上页', '上頁', 'Previous')}
          </Button>
          {current + 1} / {pages}
          <Button
            size="sm"
            variant="outline"
            disabled={current + 1 >= pages}
            onClick={() => setPage(current + 1)}
          >
            {m('下页', '下頁', 'Next')}
          </Button>
        </div>
      )}
    </div>
  );
}
