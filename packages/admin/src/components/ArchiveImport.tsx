import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileInput } from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui';
import { useStudio } from '@/lib/studio';
import { recommended, type Plan } from '@/lib/migration';
import { compareLibrary, saveRow, downloadReport, type Result } from '@/lib/migrationSave';
import { MigrationList } from './MigrationList';

function suggestions(plan: Plan, results = new Map<number, Result>()) {
  return new Set(
    plan.drafts.flatMap((row, i) => (recommended(row) && !results.get(i)?.id ? [i] : [])),
  );
}
export function ArchiveImport({ category, demo = false }: { category: string; demo?: boolean }) {
  const { msg: m, manager, locale } = useStudio();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(params.get('migrate') === '1');
  const [site, setSite] = useState('');
  const [plan, setPlan] = useState<Plan>();
  const [selected, setSelected] = useState(new Set<number>());
  const [results, setResults] = useState(new Map<number, Result>());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const stop = useRef(false),
    uploaded = useRef(new Map<string, string>());
  const saved = [...results.values()].filter((v) => v.id).length;
  const title = m('迁移博客', '遷移部落格', 'Import blog');
  const library = m(
    '无法核对现有文章和草稿，请稍后再试。',
    '無法核對現有文章和草稿，請稍後再試。',
    'Could not check existing posts and drafts. Please retry.',
  );
  function reset() {
    setPlan(undefined);
    setResults(new Map());
    setSelected(new Set());
    setError('');
    uploaded.current.clear();
  }
  function close() {
    if (busy) return;
    reset();
    setOpen(false);
    if (params.has('migrate')) {
      const next = new URLSearchParams(params);
      next.delete('migrate');
      setParams(next, { replace: true });
    }
  }
  async function preview(file: File) {
    reset();
    setBusy(true);
    try {
      const { inspectExport } = await import('@/lib/blogExport');
      const p = await inspectExport(file, category, site);
      if (!p.drafts.length) throw Error('empty');
      await compareLibrary(p).catch(() => {
        throw Error('library');
      });
      setPlan(p);
      setSelected(suggestions(p));
    } catch (e) {
      const errors: Record<string, string> = {
        library,
        empty: m(
          '文件中没有文章，请检查导出范围。',
          '檔案中沒有文章，請檢查匯出範圍。',
          'No posts found. Check your export settings.',
        ),
        ghost: m(
          '没有找到 Ghost 文章，请使用内容导出的 JSON 文件。',
          '沒有找到 Ghost 文章，請使用內容匯出的 JSON 檔。',
          'No Ghost posts found. Choose the content export JSON.',
        ),
        '1–200 Markdown files required': m(
          '请在 ZIP 中放入 1 到 200 个 Markdown 文件。',
          '請在 ZIP 中放入 1 到 200 個 Markdown 檔案。',
          'Include 1 to 200 Markdown files in the ZIP.',
        ),
        backup: m(
          '这是 VanBlog 备份，请使用备份恢复。',
          '這是 VanBlog 備份，請使用備份還原。',
          'Use backup restore for VanBlog backups.',
        ),
        site: m(
          '原站地址需以 https:// 或 http:// 开头。',
          '原站網址需以 https:// 或 http:// 開頭。',
          'Enter the original site URL including https:// or http://.',
        ),
        limit: m(
          '文件过大或超过 2000 篇，请分批导入。',
          '檔案過大或超過 2000 篇，請分批匯入。',
          'File too large or over 2,000 posts. Split the export.',
        ),
      };
      setError(
        errors[e instanceof Error ? e.message : ''] ||
          m(
            '无法读取，请按迁移指南检查文件格式和大小。',
            '無法讀取，請按遷移指南檢查檔案格式和大小。',
            'Unable to read this file. Check the format and size in the migration guide.',
          ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!plan || busy || demo) return;
    setBusy(true);
    setError('');
    stop.current = false;
    const next = new Map(results),
      pending = new Set(selected);
    const before = plan.drafts.map((r) => new Set(r.issues));
    try {
      // Saved rows already exist in the library. Keep their original report and
      // compare only the remaining rows against the latest server state.
      await compareLibrary({ ...plan, drafts: plan.drafts.filter((_, i) => !results.get(i)?.id) });
      for (const i of selected) {
        if (stop.current) break;
        if (next.get(i)?.id) continue;
        setProgress(String(selected.size - pending.size + 1) + ' / ' + selected.size);
        if (plan.drafts[i].issues.some((k) => !before[i].has(k))) {
          next.set(i, {
            error: m(
              '发现新冲突，确认后可重新勾选。',
              '發現新衝突，確認後可重新勾選。',
              'New conflict detected. Review before selecting again.',
            ),
          });
          pending.delete(i);
        } else {
          try {
            next.set(i, await saveRow(plan, i, uploaded.current));
            pending.delete(i);
          } catch {
            next.set(i, {
              error: m(
                '保存失败，请检查图片和网络后重试。',
                '儲存失敗，請檢查圖片和網路後重試。',
                'Could not save. Check images and connection before retrying.',
              ),
            });
          }
        }
        setResults(new Map(next));
      }
      setSelected(pending);
    } catch {
      setError(library);
    } finally {
      setProgress('');
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        data-testid="migration-open"
        onClick={() => setOpen(true)}
      >
        <FileInput className="size-4" />
        {title}
      </Button>
      <Modal
        open={open}
        onOpenChange={close}
        title={title}
        maxWidth="max-w-2xl"
        description={m(
          '在浏览器预览，确认后只新建草稿，不覆盖、不发布。',
          '先在瀏覽器預覽，確認後只新增草稿，不覆蓋、不發佈。',
          'Preview locally, then create new drafts. Existing posts stay untouched. Nothing is published.',
        )}
        footer={
          plan && (
            <div className="flex w-full flex-wrap items-center justify-end gap-2">
              {busy ? (
                <>
                  <span className="text-xs">{progress}</span>
                  <Button size="sm" variant="outline" onClick={() => (stop.current = true)}>
                    {m('当前篇完成后停止', '目前這篇完成後停止', 'Stop after this post')}
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" variant="ghost" onClick={reset}>
                    {m('换文件', '換檔案', 'Change file')}
                  </Button>
                  {results.size > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadReport(plan, results)}
                    >
                      {m('下载报告', '下載報告', 'Download report')}
                    </Button>
                  )}
                  {saved > 0 && (
                    <Link className="text-sm underline" to="/draft">
                      {m('草稿箱', '草稿匣', 'Drafts')} ({saved})
                    </Link>
                  )}
                  <Button size="sm" disabled={!selected.size || demo} onClick={save}>
                    {m('保存为新草稿', '儲存為新草稿', 'Save as new drafts')} ({selected.size})
                  </Button>
                </>
              )}
            </div>
          )
        }
      >
        <div className="space-y-3 text-sm">
          {demo && (
            <p className="text-amber-700">
              {m('演示站仅可预览。', '示範站僅可預覽。', 'Preview only on the demo site.')}
            </p>
          )}
          {!plan ? (
            <>
              <div className="space-y-2 rounded-lg border p-4 text-xs">
                {[
                  'WordPress|WXR (.xml)',
                  'Ghost|JSON',
                  'Hexo · Hugo · Jekyll|Markdown / ZIP',
                  'RSS · Atom|XML / RSS / Atom',
                ].map((pair) => {
                  const [name, format] = pair.split('|');
                  return (
                    <div key={name} className="flex flex-wrap justify-between gap-1">
                      <strong>{name}</strong>
                      <span className="text-muted-foreground">{format}</span>
                    </div>
                  );
                })}
              </div>
              <label className="block text-xs">
                {m(
                  'Ghost 原站地址（选填，用于补全图片链接）',
                  'Ghost 原站網址（選填，用於補全圖片連結）',
                  'Original Ghost site URL (optional, for image links)',
                )}
                <Input
                  className="mt-2"
                  type="url"
                  placeholder="https://blog.example.com"
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                  disabled={busy}
                />
              </label>
              <label
                className="block cursor-pointer rounded-lg border border-dashed bg-muted/30 p-4 text-center hover:border-primary focus-within:ring-2 focus-within:ring-primary"
                data-testid="migration-drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (busy) return;
                  if (e.dataTransfer.files.length !== 1) {
                    setError(
                      m(
                        '一次请选择一个文件，多篇 Markdown 可打包为 ZIP。',
                        '一次請選擇一個檔案，多篇 Markdown 可打包為 ZIP。',
                        'Choose one export at a time. Zip multiple Markdown files together.',
                      ),
                    );
                    return;
                  }
                  void preview(e.dataTransfer.files[0]);
                }}
              >
                <span className="mb-2 block font-medium">
                  {busy
                    ? m('正在检查…', '正在檢查…', 'Checking…')
                    : m(
                        '点击选择或拖入旧博客的导出文件',
                        '點選或拖入舊部落格的匯出檔案',
                        'Choose or drop your blog export here',
                      )}
                </span>
                <input
                  type="file"
                  data-testid="migration-file"
                  className="sr-only"
                  disabled={busy}
                  accept=".zip,.xml,.rss,.atom,.json,.md,.markdown"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void preview(file);
                  }}
                />
                <span className="text-xs text-muted-foreground">
                  {m(
                    'ZIP 最多 200 篇、50 MB，其他文件最多 2000 篇、15 MB。',
                    'ZIP 最多 200 篇、50 MB，其他檔案最多 2000 篇、15 MB。',
                    'ZIP up to 200 posts / 50 MB. Other files up to 2,000 posts / 15 MB.',
                  )}
                </span>
              </label>
              <div className="flex flex-wrap gap-4 text-xs underline">
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={
                    'https://vanblog.mereith.com/' +
                    (locale === 'en' ? 'en/' : '') +
                    'advanced/migrate'
                  }
                >
                  {m('迁移指南', '遷移指南', 'Migration guide')} ↗
                </a>
                {manager && (
                  <Link to="/site/setting?tab=backup">
                    {m('恢复 VanBlog 备份', '還原 VanBlog 備份', 'Restore VanBlog backup')}
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2 items-center">
                <strong>
                  {plan.format} · {plan.drafts.length}
                </strong>
                <span className="text-xs text-muted-foreground">
                  {m('已排除', '已排除', 'Excluded')} {plan.skipped} ·{' '}
                  {m('已保存', '已儲存', 'Saved')} {saved} · {m('失败', '失敗', 'Failed')}{' '}
                  {results.size - saved}
                </span>
              </div>
              <div className="text-xs leading-5 rounded-lg bg-muted/50 p-3">
                {m(
                  '筛选不改变勾选范围。私密文章不迁移密码。上传的图片可公开访问，外链图片仍依赖原站。',
                  '篩選不改變勾選範圍。私密文章不遷移密碼。上傳的圖片可公開存取，外連圖片仍依賴原站。',
                  'Filters keep all selections. Passwords are excluded. Uploaded images are public. Linked images still depend on their host.',
                )}
                {plan.missing.size > 0 && (
                  <p className="break-all">
                    {m('缺图', '缺圖', 'Missing')} ({plan.missing.size}) ·{' '}
                    {[...plan.missing].slice(0, 3).join(' · ')}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  variant="outline"
                  onClick={() => setSelected(suggestions(plan, results))}
                >
                  {m('仅选推荐', '僅選推薦', 'Select recommended')}
                </Button>
                <Button
                  size="sm"
                  disabled={busy}
                  variant="ghost"
                  onClick={() => setSelected(new Set())}
                >
                  {m('清空选择', '清空選擇', 'Clear selection')}
                </Button>
              </div>
              <MigrationList {...{ plan, selected, setSelected, results, busy }} />
            </>
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
        </div>
      </Modal>
    </>
  );
}
