import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';
import { api, apiFetch } from '@/lib/api';
import { toast } from 'sonner';
import { useStudio } from '@/lib/studio';

export function Attachments() {
  const { msg, manager, locale } = useStudio();
  const [list, setList] = useState<any[]>([]),
    [busy, setBusy] = useState(false);
  const url = '/api/admin/attachments';
  const load = async () => {
    const res = await apiFetch(url);
    setList(res.data || []);
  };
  useEffect(() => {
    if (manager) void load();
  }, [manager]);
  if (!manager) return null;
  return (
    <details className="rounded-lg border border-border p-4 text-sm">
      <summary className="cursor-pointer font-medium">
        {msg('视频和附件', '影片和附件', 'Videos & attachments')} · MP4 / PDF / ZIP / DOCX / XLSX (
        {list.length})
      </summary>
      <p className="my-3 text-xs text-muted-foreground">
        {msg(
          '文件保存在本机，每个最多 50 MB。任何持有链接的人都能访问，包括加密文章中的附件。',
          '檔案存在本機，每個最多 50 MB。持有連結即可存取，包括加密文章中的附件。',
          'Stored locally, up to 50 MB each. Anyone with the URL can access the file, even in a protected post.',
        )}
      </p>
      <input
        type="file"
        accept=".pdf,.mp4,.zip,.docx,.xlsx"
        disabled={busy}
        className="max-w-full"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          setBusy(true);
          try {
            const r = await api.uploadAttachment(file);
            if (r.statusCode !== 200) toast.error(r.message || 'Error');
            else await load();
          } finally {
            setBusy(false);
          }
        }}
      />
      {list.map((f) => (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" key={f.id}>
          <a href={f.src} target="_blank" rel="noreferrer" className="break-all underline">
            {f.id}
          </a>
          <span>
            {(f.bytes / 1048576).toFixed(2)} MB · {new Date(f.time).toLocaleDateString(locale)}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(`[${f.id}](${f.src})`);
              toast.success(msg('已复制', '已複製', 'Copied'));
            }}
          >
            {msg('复制', '複製', 'Copy')} Markdown
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              if (
                !confirm(
                  msg(
                    '删除后文章中的链接将失效，确认删除？',
                    '刪除後文章中的連結將失效，確認刪除？',
                    'Remove the file? Existing links will break.',
                  ),
                )
              )
                return;
              const r = await apiFetch(url + '/' + f.id, { method: 'DELETE' });
              if (r.statusCode !== 200) toast.error(r.message || 'Error');
              else await load();
            }}
          >
            {msg('删除', '刪除', 'Delete')}
          </Button>
        </div>
      ))}
    </details>
  );
}
