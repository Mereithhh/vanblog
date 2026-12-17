import { useEffect, useState } from 'react';
import { Button, Card, Textarea } from '@/components/ui';
import { useStudio } from '@/lib/studio';
import { apiFetch } from '@/lib/api';
import { toast } from 'sonner';
const url = '/api/admin/moments';
export default function Moments() {
  const { msg, locale } = useStudio();
  const [text, setText] = useState(''),
    [busy, setBusy] = useState(false);
  const [list, setList] = useState<any[]>([]);
  const load = async () => {
    const r = await apiFetch(url);
    setList(r.data || []);
  };
  useEffect(() => {
    void load();
  }, []);
  const save = async (id?: number) => {
    if (id && !confirm(msg('删除这条动态？', '刪除這則動態？', 'Delete this note?'))) return;
    setBusy(true);
    try {
      const r = await (id
        ? apiFetch(url + '/' + id, { method: 'DELETE' })
        : apiFetch(url, { method: 'POST', body: { content: text } }));
      if (r.statusCode !== 200) {
        toast.error(r.message || 'Error');
        return;
      }
      if (!id) setText('');
      await load();
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{msg('动态', '動態', 'Notes')}</h1>
        <a href="/moment" target="_blank" rel="noreferrer" className="text-sm underline">
          /moment ↗
        </a>
      </div>
      <Card className="p-4 space-y-3">
        <Textarea
          rows={4}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={msg('记下此刻，不需要标题…', '記下此刻，不需要標題…', 'Write a short note…')}
        />
        <div className="flex items-center justify-between text-xs">
          <span>{text.length} / 2000</span>
          <Button disabled={busy || !text.trim()} onClick={() => save()}>
            {msg('公开发布', '公開發佈', 'Publish publicly')}
          </Button>
        </div>
      </Card>
      {list.map((m) => (
        <Card className="p-4" key={m.id}>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            {new Date(m.createdAt).toLocaleString(locale)}
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => save(m.id)}>
              {msg('删除', '刪除', 'Delete')}
            </Button>
          </div>
          <p className="whitespace-pre-wrap break-words">{m.content}</p>
        </Card>
      ))}
    </section>
  );
}
