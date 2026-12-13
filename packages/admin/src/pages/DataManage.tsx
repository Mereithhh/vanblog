import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  Input,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';

export default function DataManagePage() {
  const { t } = useAdminLocale();
  const [categories, setCategories] = useState<any[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [socials, setSocials] = useState<any[]>([]);
  const [newCat, setNewCat] = useState('');
  const [newLink, setNewLink] = useState({ name: '', url: '', desc: '', logo: '' });

  const loadAll = async () => {
    const [cRes, tRes, lRes, sRes] = await Promise.all([
      api.getCategories(true),
      api.getTags(),
      api.getLinks(),
      api.getSocials(),
    ]);
    setCategories(Array.isArray(cRes?.data) ? cRes.data : []);
    setTags(Array.isArray(tRes?.data) ? tRes.data : []);
    setLinks(Array.isArray(lRes?.data) ? lRes.data : []);
    setSocials(Array.isArray(sRes?.data) ? sRes.data : []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const moveCategory = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    [next[idx], next[target]] = [next[target], next[idx]];
    setCategories(next);
    await api.reorderCategories(next.map((c) => c.name));
    toast.success('分类排序已更新');
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{t('dataManage')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">分类、标签、友情链接与社交媒体</p>
      </div>

      <Tabs defaultValue="categories">
        <TabsList className="mb-4">
          <TabsTrigger value="categories">分类 ({categories.length})</TabsTrigger>
          <TabsTrigger value="tags">标签 ({tags.length})</TabsTrigger>
          <TabsTrigger value="links">友链 ({links.length})</TabsTrigger>
          <TabsTrigger value="socials">社交媒体 ({socials.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-3">
          <Card className="p-3 flex gap-2">
            <Input
              placeholder="新增分类名称"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
            />
            <Button
              onClick={async () => {
                if (!newCat.trim()) return;
                const res = await api.createCategory({ name: newCat.trim() });
                if (res?.statusCode === 200) {
                  setNewCat('');
                  toast.success('分类已创建');
                  loadAll();
                }
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              添加
            </Button>
          </Card>

          <Card className="divide-y divide-border">
            {categories.map((cat, idx) => (
              <div key={cat.name} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{cat.name}</span>
                  {cat.private && <Badge variant="warning">加密</Badge>}
                  {cat.hide && <Badge variant="secondary">隐藏</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    隐藏
                    <Switch
                      checked={Boolean(cat.hide)}
                      onCheckedChange={async (v) => {
                        await api.updateCategory(cat.name, { hide: v });
                        loadAll();
                      }}
                    />
                  </label>
                  <Button size="icon" variant="ghost" onClick={() => moveCategory(idx, -1)}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => moveCategory(idx, 1)}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={async () => {
                      if (!window.confirm(`确定删除分类 ${cat.name}？`)) return;
                      await api.deleteCategory(cat.name);
                      loadAll();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="tags">
          <Card className="p-4 flex flex-wrap gap-2">
            {tags.map((tg) => (
              <div
                key={tg}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs"
              >
                <span>{tg}</span>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-red-500 cursor-pointer"
                  onClick={async () => {
                    if (!window.confirm(`删除标签 ${tg}？`)) return;
                    await api.deleteTag(tg);
                    loadAll();
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="links" className="space-y-3">
          <Card className="p-4 grid grid-cols-1 sm:grid-cols-4 gap-2">
            <Input
              placeholder="名称"
              value={newLink.name}
              onChange={(e) => setNewLink({ ...newLink, name: e.target.value })}
            />
            <Input
              placeholder="URL (https://...)"
              value={newLink.url}
              onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
            />
            <Input
              placeholder="简介"
              value={newLink.desc}
              onChange={(e) => setNewLink({ ...newLink, desc: e.target.value })}
            />
            <Button
              onClick={async () => {
                if (!newLink.name || !newLink.url) return;
                await api.createLink(newLink);
                setNewLink({ name: '', url: '', desc: '', logo: '' });
                toast.success('友链已添加');
                loadAll();
              }}
            >
              添加友链
            </Button>
          </Card>
          <Card className="divide-y divide-border">
            {links.map((l) => (
              <div key={l.name} className="px-4 py-3 flex flex-wrap items-center justify-between text-xs">
                <div>
                  <div className="font-medium text-sm">{l.name}</div>
                  <div className="text-muted-foreground">{l.url} · {l.desc}</div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await api.deleteLink(l.name);
                    loadAll();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="socials">
          <Card className="divide-y divide-border">
            {socials.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">暂无社交媒体链接</div>
            ) : (
              socials.map((s) => (
                <div key={s.type} className="px-4 py-3 flex flex-wrap items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold">{s.label || s.type}</span> ·{' '}
                    <span className="text-muted-foreground">{s.value}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await api.deleteSocial(s.type);
                      loadAll();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              ))
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
