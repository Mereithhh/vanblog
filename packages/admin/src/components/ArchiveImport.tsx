import { useState } from 'react';
import { Button, Modal } from '@/components/ui';
import { api } from '@/lib/api';
import { useStudio } from '@/lib/studio';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import type { inspectArchive } from '@/lib/archive';

type Plan = ReturnType<typeof inspectArchive>;
export function ArchiveImport({ category }: { category: string }) {
  const { msg } = useStudio(),
    navigate = useNavigate();
  const [plan, setPlan] = useState<Plan>(),
    [progress, setProgress] = useState(''),
    [busy, setBusy] = useState(false);
  const preview = async (file: File) => {
    setBusy(true);
    try {
      if (file.size > 50 * 1024 * 1024) throw Error('ZIP > 50 MB');
      const { inspectArchive } = await import('@/lib/archive');
      const candidate = inspectArchive(new Uint8Array(await file.arrayBuffer()), category);
      const published = await api.getArticles({ page: 1, pageSize: -1 });
      const titles = new Set((published.data?.articles || []).map((p: any) => p.title));
      for (const d of candidate.drafts) if (titles.has(d.title)) candidate.duplicates.add(d.title);
      setPlan(candidate);
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (!plan || busy) return;
    setBusy(true);
    const uploaded = new Map<string, string>();
    let done = 0;
    try {
      for (const key of plan.images) {
        setProgress(`${uploaded.size + 1} / ${plan.images.size} · ${key}`);
        const file = new File([new Uint8Array(plan.files[key])], key.split('/').pop()!);
        const r = await api.uploadImg(file);
        if (!r.data?.src) throw Error(r.message || key);
        uploaded.set(key, r.data.src);
      }
      for (const d of plan.drafts) {
        setProgress(`${done + 1} / ${plan.drafts.length} · ${d.title}`);
        const r = await api.createDraft(d.build(uploaded));
        if (r.statusCode !== 200) throw Error(r.message || d.title);
        done++;
      }
      toast.success(msg('已导入草稿', '已匯入草稿', 'Imported as drafts'));
      navigate('/draft');
    } catch (e) {
      toast.error(
        msg('已导入草稿数', '已匯入草稿數', 'Drafts saved') +
          ' ' +
          done +
          ' / ' +
          plan.drafts.length +
          ' · ' +
          String(e),
      );
    } finally {
      setBusy(false);
      setProgress('');
      setPlan(undefined);
    }
  };
  return (
    <>
      <label className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs font-medium cursor-pointer hover:bg-muted">
        {msg('导入图文 ZIP', '匯入圖文 ZIP', 'Import ZIP')}
        <input
          type="file"
          hidden
          accept=".zip"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void preview(f);
          }}
        />
      </label>
      <Modal
        open={!!plan}
        onOpenChange={(v) => {
          if (!busy && !v) setPlan(undefined);
        }}
        title={msg('导入预览', '匯入預覽', 'Import preview')}
        footer={
          <Button disabled={busy} onClick={save}>
            {msg('保存为新草稿', '儲存為新草稿', 'Save as new drafts')}
          </Button>
        }
      >
        {plan && (
          <div className="text-sm space-y-3 break-words">
            <strong>
              {plan.drafts.length} Markdown · {plan.images.size} {msg('张配图', '張圖片', 'images')}
            </strong>
            <p>
              {msg(
                '图片会上传到公开图床。缺图保留原路径，同名文章不会被覆盖。',
                '圖片會上傳到公開圖床。缺圖保留原路徑，同名文章不會被覆蓋。',
                'Images will be public. Missing links stay as written. Existing posts are never overwritten.',
              )}
            </p>
            <ul className="max-h-44 overflow-auto">
              {plan.drafts.map((d, i) => (
                <li key={i}>
                  {d.title}{' '}
                  {plan.duplicates.has(d.title) && msg('（同名）', '（同名）', '(duplicate)')}
                </li>
              ))}
            </ul>
            {!!plan.missing.size && (
              <p className="text-amber-600">
                {msg('缺图', '缺圖', 'Missing')} ({plan.missing.size}) ·{' '}
                {Array.from(plan.missing).slice(0, 5).join(', ')}
              </p>
            )}
            <p role="status">{progress}</p>
          </div>
        )}
      </Modal>
    </>
  );
}
