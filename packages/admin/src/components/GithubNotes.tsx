import { useState } from 'react';
import { toast } from 'sonner';
import { Button, Input, Modal, NativeSelect, Switch } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useStudio } from '@/lib/studio';

const url = '/api/admin/github-notes';
const defaults = { repo: '', branch: 'HEAD', folder: '', category: '', enabled: false };
type Source = typeof defaults & {
  lastRun?: string;
  imported?: number;
  pending?: number;
  error?: string;
};
export function GithubNotes({ categories }: { categories: string[] }) {
  const { manager, msg, locale } = useStudio();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Source>(defaults);
  if (!manager) return null;
  const title = msg('同步 GitHub 笔记', '同步 GitHub 筆記', 'Sync GitHub notes');
  const request = async (action: 'open' | 'save' | 'run') => {
    if (busy) return;
    setBusy(true);
    try {
      if (action === 'open') {
        const res = await apiFetch<Source>(url);
        if (res.statusCode !== 200) throw Error(res.message);
        setForm(res.data || { ...defaults, category: categories[0] || '默认分类' });
        setOpen(true);
        return;
      }
      const saved = await apiFetch<Source>(url, { method: 'PUT', body: form });
      if (saved.statusCode !== 200 || !saved.data) throw Error(saved.message);
      setForm(saved.data);
      if (action === 'run') {
        const result = await apiFetch<Source>(url, { method: 'POST' });
        if (result.statusCode !== 200 || !result.data) {
          const current = await apiFetch<Source>(url);
          if (current.data) setForm(current.data);
          throw Error(result.message);
        }
        setForm(result.data);
      }
      toast.success(msg('已保存', '已儲存', 'Saved'));
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        data-testid="github-notes"
        disabled={busy}
        onClick={() => request('open')}
      >
        {title}
      </Button>
      <Modal
        open={open}
        onOpenChange={(v) => !busy && setOpen(v)}
        title={title}
        footer={
          <>
            <Button variant="outline" disabled={busy || !form.repo} onClick={() => request('save')}>
              {msg('仅保存', '僅儲存', 'Save settings')}
            </Button>
            <Button disabled={busy || !form.repo} onClick={() => request('run')}>
              {busy
                ? msg('处理中…', '處理中…', 'Working…')
                : msg('保存并同步', '儲存並同步', 'Save and sync')}
            </Button>
          </>
        }
      >
        <fieldset className="grid min-w-0 gap-4 text-sm" disabled={busy}>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {msg(
              '仅限可信的公开仓库。每次最多为 25 篇新增或有改动的 Markdown 创建新草稿，不覆盖原稿、不自动发布。相对图片链接指向 GitHub 对应版本。',
              '只用可信的公開儲存庫。每次最多將 25 篇新增或變更的 Markdown 存成新草稿，不覆蓋或發佈。相對圖片連結指向 GitHub 對應版本。',
              'Use a trusted public repository. Each run adds up to 25 new or changed Markdown files as new drafts. Nothing is overwritten or published. Relative images link to that GitHub revision.',
            )}
          </p>
          {(
            [
              ['repo', msg('公开仓库', '公開儲存庫', 'Public repository'), 'owner/repo'],
              ['branch', msg('分支', '分支', 'Branch'), 'HEAD'],
              [
                'folder',
                msg(
                  '目录（留空同步整个仓库）',
                  '目錄（留空同步整個儲存庫）',
                  'Folder (empty for the entire repository)',
                ),
                'notes',
              ],
            ] as const
          ).map(([key, label, hint]) => (
            <label key={key} className="grid gap-1">
              {label}
              <Input
                placeholder={hint}
                data-testid={'github-' + key}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </label>
          ))}
          <label className="grid gap-1">
            {msg('草稿分类', '草稿分類', 'Draft category')}
            <NativeSelect
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {Array.from(new Set([form.category, ...categories]))
                .filter(Boolean)
                .map((c) => (
                  <option key={c}>{c}</option>
                ))}
            </NativeSelect>
          </label>
          <label className="flex justify-between">
            {msg('每小时同步', '每小時同步', 'Sync hourly')}
            <Switch
              checked={form.enabled}
              onCheckedChange={(enabled) => setForm({ ...form, enabled })}
            />
          </label>
          {form.lastRun && (
            <div role="status" className="border-t pt-3 text-xs">
              {new Date(form.lastRun).toLocaleString(locale)} ·{' '}
              {msg('新建草稿', '新增草稿', 'Drafts added')} {form.imported} ·{' '}
              {msg('待同步', '待同步', 'Pending')} {form.pending}
              {form.error && <p className="mt-2 text-destructive">{form.error}</p>}
            </div>
          )}
        </fieldset>
      </Modal>
    </>
  );
}
