import { ChevronLeft, ChevronRight, PenLine, Plus, Search, Send, Trash2 } from 'lucide-react';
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
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('默认分类');
  const [tags, setTags] = useState('');

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = async (p = page, kw = appliedSearch) => {
    const [dRes, cRes] = await Promise.all([
      api.getDrafts({ page: p, pageSize, title: kw || undefined }),
      api.getCategories(false),
    ]);
    const list = dRes?.data?.drafts || [];
    setDrafts(list);
    setTotal(Number(dRes?.data?.total ?? list.length));
    const cats = Array.isArray(cRes?.data) ? cRes.data : [];
    setCategories(cats);
    if (cats.length && !categories.length) setCategory(cats[0]);
  };

  useEffect(() => {
    load(page, appliedSearch);
  }, [page, appliedSearch]);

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
      load(page, appliedSearch);
    } else {
      toast.error(res?.message || '发布失败');
    }
  };

  const handleDelete = async (d: any) => {
    if (!window.confirm(`确定删除草稿《${d.title}》吗？`)) return;
    const res = await api.deleteDraft(d.id);
    if (res?.statusCode === 200) {
      toast.success('草稿已删除');
      const nextPage = drafts.length <= 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) setPage(nextPage);
      else load(nextPage, appliedSearch);
    } else {
      toast.error(res?.message || '删除失败');
    }
  };

  const triggerSearch = () => {
    const kw = search.trim();
    setPage(1);
    if (kw === appliedSearch) load(1, kw);
    else setAppliedSearch(kw);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('drafts')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">共 {total} 篇草稿</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-52">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="按标题检索草稿…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') triggerSearch();
              }}
              className="pl-8 h-8 text-xs"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={triggerSearch}>
            搜索
          </Button>
          <Button size="sm" data-testid="new-draft-btn" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            新建草稿
          </Button>
        </div>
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

      {total > pageSize && (
        <Card className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground">
            第 {page} / {totalPages} 页 · 共 {total} 篇草稿
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              上一页
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              下一页
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>
      )}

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
