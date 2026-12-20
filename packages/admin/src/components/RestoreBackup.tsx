import { useState } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useStudio } from '@/lib/studio';
import { Button, Modal } from '@/components/ui';
import { api } from '@/lib/api';

export function RestoreBackup() {
  const { msg: m } = useStudio();
  const [plan, setPlan] = useState<{ file: File; data: any; current: string; old: string }>();
  const [busy, setBusy] = useState(false);
  const [keep, setKeep] = useState(true);
  async function read(file: File) {
    setBusy(true);
    try {
      const data = JSON.parse(await file.text());
      if (!data?.meta?.siteInfo || !Array.isArray(data.articles) || !Array.isArray(data.drafts))
        throw Error();
      const r = await api.getSiteInfo();
      if (r.statusCode !== 200 || !r.data?.baseUrl) {
        toast.error(
          m(
            '无法读取当前网址，请检查站点设置',
            '無法讀取目前網址，請檢查網站設定',
            'Check the current site URL before restoring.',
          ),
        );
        return;
      }
      setKeep(true);
      setPlan({
        file,
        data,
        current: r.data.baseUrl,
        old: String(data.meta.siteInfo.baseUrl || ''),
      });
    } catch {
      toast.error(
        m(
          '无法读取备份，请检查文件和网络',
          '無法讀取備份，請檢查檔案與網路',
          'Check the backup file and your connection.',
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function restore() {
    if (!plan || busy) return;
    setBusy(true);
    try {
      const { file, data, current } = plan;
      const updated = {
        ...data,
        meta: { ...data.meta, siteInfo: { ...data.meta.siteInfo, baseUrl: current } },
      };
      const r = await api.importBackup(
        keep ? new File([JSON.stringify(updated)], file.name, { type: 'application/json' }) : file,
      );
      if (r.statusCode !== 200) throw Error();
      setPlan(undefined);
      toast.success(m('备份已恢复', '已還原備份', 'Backup restored.'));
      window.location.reload();
    } catch {
      toast.error(
        m(
          '恢复失败，请检查站点数据',
          '還原失敗，請檢查網站資料',
          'Restore failed. Check your site data.',
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <label className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3.5 text-sm font-medium hover:bg-muted cursor-pointer">
        <Upload className="size-4" />
        {m('导入备份恢复', '匯入備份還原', 'Restore backup')}
        <input
          type="file"
          accept="application/json"
          disabled={busy}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void read(f);
          }}
        />
      </label>
      <Modal
        open={!!plan}
        onOpenChange={(open) => {
          if (!open && !busy) setPlan(undefined);
        }}
        title={m('确认恢复备份', '確認還原備份', 'Review backup')}
      >
        {plan && (
          <div className="space-y-4 text-sm break-words">
            <strong>
              {plan.data.meta.siteInfo.siteName} · {plan.data.articles.length}{' '}
              {m('篇文章', '篇文章', 'posts')} · {plan.data.drafts.length}{' '}
              {m('篇草稿', '篇草稿', 'drafts')}
            </strong>
            {plan.current !== plan.old ? (
              <fieldset disabled={busy} className="space-y-2">
                <legend>
                  {m(
                    '恢复后使用哪个网址？',
                    '還原後使用哪個網址？',
                    'Which site URL should be used?',
                  )}
                </legend>
                {[true, false].map((k) => (
                  <label
                    key={String(k)}
                    className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer has-[:checked]:border-primary"
                  >
                    <input
                      type="radio"
                      name="restore-url"
                      checked={keep === k}
                      disabled={!k && !plan.old}
                      onChange={() => setKeep(k)}
                    />
                    <span className="min-w-0">
                      {k
                        ? m('保留当前网址', '保留目前網址', 'Keep current URL')
                        : m('使用备份网址', '使用備份網址', 'Use backup URL')}
                      <span className="block text-muted-foreground break-all">
                        {k ? plan.current : plan.old || '—'}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <p>{plan.current}</p>
            )}
            <p>
              {m(
                '将导入数据并覆盖其他站点设置，保留当前管理员账号。本地图片需要单独恢复。',
                '將匯入資料並覆蓋其他網站設定，保留目前管理員帳號。本機圖片需要另行還原。',
                'This imports data and replaces other settings. Your admin account stays unchanged. Restore local images separately.',
              )}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={busy} onClick={() => setPlan(undefined)}>
                {m('取消', '取消', 'Cancel')}
              </Button>
              <Button data-testid="confirm-restore" disabled={busy} onClick={restore}>
                {busy
                  ? m('正在恢复…', '正在還原…', 'Restoring…')
                  : m('确认恢复', '確認還原', 'Restore')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
