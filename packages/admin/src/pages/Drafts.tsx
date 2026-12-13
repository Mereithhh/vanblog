import { PenLine, Plus, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Label, Modal, NativeSelect } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { formatDate, parseTagTokens } from '@/lib/utils';

export default function DraftsPage() {
  const navigate = useNavigate();
  const { t } = useAdminLocale();
  const [drafts, setDrafts] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('默认分类');
  const [tags, setTags] = useState('');

  const load = async () => {
    const [dRes, cRes] = await Promise.all([
      api.getDrafts({ page: 1, pageSize: 50 }),
      api.getCategories(false),
    ]);
    setDrafts(dRes?.data?.drafts || []);
    const cats = Array.isArray(cRes?.data) ? cRes.data : [];
    setCategories(cats);
    if (cats.length) setCategory(cats[0]);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    if (!title.trim()) {
      toast.error('请输入草稿标题');
      return;
    }
    const res = await api.createDraft({
      title: title.trim(),
      content: '<!-- more -->\n',
      category: category || '默认分类',
      tags: parseTagTokens(tags),
    });
    if (res?.statusCode === 200 && res?.data?.id) {
      setOpen(false);
      navigate(`/editor?type=draft&id=${res.data.id}`);
    } else {
      toast.error(res?.message || '创建失败');
    }
  };

  const handlePublish = async (d: any) => {
    const res = await api.publishDraft(d.id, {});
    if (res?.statusCode === 200) {
      toast.success(`《${d.title}》已发布为正式文章`);
      load();
    } else {
      toast.error(res?.message || '发布失败');
    }
  };

  const handleDelete = async (d: any) => {
    if (!window.confirm(`确定删除草稿《${d.title}》吗？`)) return;
    const res = await api.deleteDraft(d.id);
    if (res?.statusCode === 200) {
      toast.success('草稿已删除');
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('drafts')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">共 {drafts.length} 篇草稿</p>
        </div>
        <Button size="sm" data-testid="new-draft-btn" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          新建草稿
        </Button>
      </div>

      <Card className="divide-y divide-border">
        {drafts.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">暂无草稿</div>
        ) : (
          drafts.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <Link
                  to={`/editor?type=draft&id=${d.id}`}
                  className="text-sm font-medium hover:underline"
                >
                  {d.title}
                </Link>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <Badge variant="outline">{d.category}</Badge>
                  <span>更新于 {formatDate(d.updatedAt)}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/editor?type=draft&id=${d.id}`)}
                >
                  <PenLine className="h-3.5 w-3.5" />
                  编辑
                </Button>
                <Button size="sm" variant="secondary" onClick={() => handlePublish(d)}>
                  <Send className="h-3.5 w-3.5" />
                  发布
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(d)}>
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="新建草稿"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={handleCreate}>创建并编辑</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>草稿标题 *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label>分类</Label>
            <NativeSelect value={category} onChange={(e) => setCategory(e.target.value)}>
              {Array.from(new Set(['默认分类', ...categories])).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div>
            <Label>标签</Label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="逗号分隔" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
