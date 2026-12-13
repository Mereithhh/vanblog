import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Card, Input, Label, Modal, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';

export default function TemplatesPage() {
  const navigate = useNavigate();
  const { t } = useAdminLocale();
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', category: '', content: '' });

  const load = async () => {
    const res = await api.listTemplates();
    setItems(Array.isArray(res?.data) ? res.data : []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast.error('请输入模板名称');
      return;
    }
    const res = await api.createTemplate(form);
    if (res?.statusCode === 200) {
      toast.success('模板已保存');
      setOpen(false);
      setForm({ name: '', description: '', category: '', content: '' });
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('templates')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">管理常用写作模板，一键生成新草稿</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          新建模板
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((tpl) => (
          <Card key={tpl.id} className="p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">{tpl.name}</div>
              <div className="text-xs text-muted-foreground mt-1">{tpl.description || '无描述'}</div>
              <pre className="mt-2 max-h-24 overflow-hidden rounded-lg bg-muted p-2 text-[11px] text-muted-foreground whitespace-pre-wrap">
                {String(tpl.content || '').slice(0, 180)}
              </pre>
            </div>
            <div className="flex justify-between pt-2 border-t border-border">
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  const res = await api.createDraft({
                    title: `${tpl.name} - 草稿`,
                    content: tpl.content || '',
                    category: tpl.category || '默认分类',
                    tags: tpl.tags || [],
                  });
                  if (res?.data?.id) navigate(`/editor?type=draft&id=${res.data.id}`);
                }}
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                以此新建草稿
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await api.deleteTemplate(tpl.id);
                  toast.success('已删除');
                  load();
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="新建文章模板"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreate}>保存模板</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>模板名称 *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>描述</Label>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div>
            <Label>Markdown 模板内容</Label>
            <Textarea
              rows={8}
              className="font-mono text-xs"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
