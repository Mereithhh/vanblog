import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  Input,
  NativeSelect,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';

const BUILTIN_SOCIAL_OPTIONS = [
  { value: 'github', label: 'GitHub' },
  { value: 'email', label: 'Email (邮箱)' },
  { value: 'bilibili', label: 'Bilibili' },
  { value: 'gitee', label: 'Gitee' },
  { value: 'wechat', label: '微信二维码 (图片 URL)' },
  { value: 'wechat-dark', label: '微信暗色二维码 (图片 URL)' },
  { value: 'custom', label: '自定义链接' },
];

export default function DataManagePage() {
  const { t } = useAdminLocale();
  const [categories, setCategories] = useState<any[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [socials, setSocials] = useState<any[]>([]);
  const [menus, setMenus] = useState<any[]>([]);

  const [newCat, setNewCat] = useState('');
  const [newLink, setNewLink] = useState({ name: '', url: '', desc: '', logo: '' });
  const [newSocial, setNewSocial] = useState({ type: 'github', value: '', label: '' });
  const [newMenu, setNewMenu] = useState({ name: '', value: '' });

  const loadAll = async () => {
    const [cRes, tRes, lRes, sRes, mRes] = await Promise.all([
      api.getCategories(true),
      api.getTags(),
      api.getLinks(),
      api.getSocials(),
      api.getMenu().catch(() => null),
    ]);
    setCategories(Array.isArray(cRes?.data) ? cRes.data : []);
    setTags(Array.isArray(tRes?.data) ? tRes.data : []);
    setLinks(Array.isArray(lRes?.data) ? lRes.data : []);
    setSocials(Array.isArray(sRes?.data) ? sRes.data : []);
    const menuData = mRes?.data?.data || mRes?.data;
    setMenus(Array.isArray(menuData) ? menuData : []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const moveCategory = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const prev = categories;
    const next = [...categories];
    [next[idx], next[target]] = [next[target], next[idx]];
    setCategories(next);
    const res = await api.reorderCategories(next.map((c) => c.name));
    if (res?.statusCode === 200) {
      toast.success('分类排序已更新');
    } else {
      setCategories(prev);
      toast.error(res?.message || '排序更新失败');
    }
  };

  const saveMenus = async (next: any[], msg = '导航菜单已保存') => {
    const normalized = next.map((item, idx) => ({
      ...item,
      id: idx,
      level: item.level ?? 0,
    }));
    const res = await api.updateMenu({ data: normalized });
    if (res?.statusCode === 200) {
      setMenus(normalized);
      toast.success(msg);
    } else {
      toast.error(res?.message || '菜单保存失败');
    }
  };

  const moveMenu = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= menus.length) return;
    const next = [...menus];
    [next[idx], next[target]] = [next[target], next[idx]];
    await saveMenus(next, '导航顺序已更新');
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{t('dataManage')}</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          分类、标签、友情链接、社交媒体与顶部导航菜单
        </p>
      </div>

      <Tabs defaultValue="categories">
        <TabsList className="mb-4 flex-wrap h-auto">
          <TabsTrigger value="categories">分类 ({categories.length})</TabsTrigger>
          <TabsTrigger value="tags">标签 ({tags.length})</TabsTrigger>
          <TabsTrigger value="links">友链 ({links.length})</TabsTrigger>
          <TabsTrigger value="socials">社交媒体 ({socials.length})</TabsTrigger>
          <TabsTrigger value="menus">导航菜单 ({menus.length})</TabsTrigger>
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
                } else {
                  toast.error(res?.message || '创建分类失败');
                }
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              添加
            </Button>
          </Card>

          <Card className="divide-y divide-border">
            {categories.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">暂无分类</div>
            ) : (
              categories.map((cat, idx) => {
                const isHidden = Boolean(cat.hidden ?? cat.hide);
                return (
                  <div
                    key={cat.name}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{cat.name}</span>
                      {cat.private && <Badge variant="warning">加密</Badge>}
                      {isHidden && <Badge variant="secondary">隐藏</Badge>}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        隐藏
                        <Switch
                          data-testid={`cat-hide-${cat.name}`}
                          checked={isHidden}
                          onCheckedChange={async (v) => {
                            const res = await api.updateCategory(cat.name, { hidden: v });
                            if (res?.statusCode === 200) {
                              toast.success(v ? `已隐藏分类「${cat.name}」` : `已取消隐藏「${cat.name}」`);
                              loadAll();
                            } else {
                              toast.error(res?.message || '更新分类失败');
                            }
                          }}
                        />
                      </label>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="重命名分类"
                        onClick={async () => {
                          const nextName = window.prompt('输入新的分类名称：', cat.name)?.trim();
                          if (!nextName || nextName === cat.name) return;
                          const res = await api.updateCategory(cat.name, { name: nextName });
                          if (res?.statusCode === 200) {
                            toast.success(`已重命名为「${nextName}」`);
                            loadAll();
                          } else {
                            toast.error(res?.message || '重命名失败');
                          }
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" disabled={idx === 0} onClick={() => moveCategory(idx, -1)}>
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={idx === categories.length - 1}
                        onClick={() => moveCategory(idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={async () => {
                          if (!window.confirm(`确定删除分类 ${cat.name}？`)) return;
                          const res = await api.deleteCategory(cat.name);
                          if (res?.statusCode === 200) {
                            toast.success('分类已删除');
                            loadAll();
                          } else {
                            toast.error(res?.message || '删除分类失败');
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </Card>
        </TabsContent>

        <TabsContent value="tags">
          <Card className="p-4 flex flex-wrap gap-2">
            {tags.length === 0 ? (
              <div className="w-full py-6 text-center text-xs text-muted-foreground">暂无标签</div>
            ) : (
              tags.map((tg) => (
                <div
                  key={tg}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs"
                >
                  <span>{tg}</span>
                  <button
                    type="button"
                    title="重命名标签"
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    onClick={async () => {
                      const nextName = window.prompt('输入新的标签名称：', tg)?.trim();
                      if (!nextName || nextName === tg) return;
                      const res = await api.updateTag(tg, nextName);
                      if (res?.statusCode === 200) {
                        toast.success(`标签已重命名为「${nextName}」`);
                        loadAll();
                      } else {
                        toast.error(res?.message || '重命名失败');
                      }
                    }}
                  >
                    <Pencil className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    title="删除标签"
                    className="text-muted-foreground hover:text-red-500 cursor-pointer"
                    onClick={async () => {
                      if (!window.confirm(`删除标签 ${tg}？`)) return;
                      const res = await api.deleteTag(tg);
                      if (res?.statusCode === 200) {
                        toast.success('标签已删除');
                        loadAll();
                      } else {
                        toast.error(res?.message || '删除失败');
                      }
                    }}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </Card>
        </TabsContent>

        <TabsContent value="links" className="space-y-3">
          <Card className="p-4 grid grid-cols-1 sm:grid-cols-5 gap-2">
            <Input
              placeholder="名称 *"
              value={newLink.name}
              onChange={(e) => setNewLink({ ...newLink, name: e.target.value })}
            />
            <Input
              placeholder="URL (https://...) *"
              value={newLink.url}
              onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
            />
            <Input
              placeholder="简介"
              value={newLink.desc}
              onChange={(e) => setNewLink({ ...newLink, desc: e.target.value })}
            />
            <Input
              placeholder="头像 Logo URL"
              value={newLink.logo}
              onChange={(e) => setNewLink({ ...newLink, logo: e.target.value })}
            />
            <Button
              onClick={async () => {
                if (!newLink.name.trim() || !newLink.url.trim()) {
                  toast.error('请填写友链名称和 URL');
                  return;
                }
                const res = await api.createLink({
                  name: newLink.name.trim(),
                  url: newLink.url.trim(),
                  desc: newLink.desc.trim(),
                  logo: newLink.logo.trim(),
                });
                if (res?.statusCode === 200) {
                  setNewLink({ name: '', url: '', desc: '', logo: '' });
                  toast.success('友链已添加');
                  loadAll();
                } else {
                  toast.error(res?.message || '添加友链失败');
                }
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              添加友链
            </Button>
          </Card>
          <Card className="divide-y divide-border">
            {links.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">暂无友链</div>
            ) : (
              links.map((l) => (
                <div key={l.name} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-sm">{l.name}</div>
                    <div className="text-muted-foreground truncate">
                      {l.url}
                      {l.desc ? ` · ${l.desc}` : ''}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      if (!window.confirm(`确定删除友链 ${l.name}？`)) return;
                      const res = await api.deleteLink(l.name);
                      if (res?.statusCode === 200) {
                        toast.success('友链已删除');
                        loadAll();
                      } else {
                        toast.error(res?.message || '删除友链失败');
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              ))
            )}
          </Card>
        </TabsContent>

        <TabsContent value="socials" className="space-y-3">
          <Card className="p-4 grid grid-cols-1 sm:grid-cols-4 gap-2">
            <NativeSelect
              value={newSocial.type}
              onChange={(e) => setNewSocial({ ...newSocial, type: e.target.value })}
            >
              {BUILTIN_SOCIAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </NativeSelect>
            {newSocial.type === 'custom' && (
              <Input
                placeholder="显示名称（如 X / Telegram）*"
                value={newSocial.label}
                onChange={(e) => setNewSocial({ ...newSocial, label: e.target.value })}
              />
            )}
            <Input
              className={newSocial.type === 'custom' ? '' : 'sm:col-span-2'}
              placeholder={
                newSocial.type === 'email'
                  ? '邮箱地址 (you@example.com)'
                  : newSocial.type.startsWith('wechat')
                    ? '二维码图片 URL (https://...)'
                    : '主页链接 (https://...)'
              }
              value={newSocial.value}
              onChange={(e) => setNewSocial({ ...newSocial, value: e.target.value })}
            />
            <Button
              data-testid="add-social-btn"
              onClick={async () => {
                if (!newSocial.value.trim()) {
                  toast.error('请填写社交链接或值');
                  return;
                }
                if (newSocial.type === 'custom' && !newSocial.label.trim()) {
                  toast.error('自定义社交链接请填写显示名称');
                  return;
                }
                const payload: any = {
                  type: newSocial.type,
                  value: newSocial.value.trim(),
                };
                if (newSocial.type === 'custom') {
                  payload.label = newSocial.label.trim();
                }
                const res = await api.updateSocial(payload);
                if (res?.statusCode === 200) {
                  setNewSocial({ type: 'github', value: '', label: '' });
                  toast.success('社交媒体已保存');
                  loadAll();
                } else {
                  toast.error(res?.message || '保存失败');
                }
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              添加 / 更新
            </Button>
          </Card>

          <Card className="divide-y divide-border">
            {socials.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">暂无社交媒体链接</div>
            ) : (
              socials.map((s) => {
                const socialKey = s.id || s.type;
                return (
                  <div
                    key={socialKey}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold">{s.label || s.type}</span> ·{' '}
                      <span className="text-muted-foreground break-all">{s.value}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const res = await api.deleteSocial(socialKey);
                        if (res?.statusCode === 200) {
                          toast.success('已删除社交链接');
                          loadAll();
                        } else {
                          toast.error(res?.message || '删除失败');
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                );
              })
            )}
          </Card>
        </TabsContent>

        <TabsContent value="menus" className="space-y-3">
          <Card className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Input
              placeholder="菜单名称（如：分类 / 专栏）"
              value={newMenu.name}
              onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })}
            />
            <Input
              placeholder="跳转路径或链接（如 /category 或 https://...）"
              value={newMenu.value}
              onChange={(e) => setNewMenu({ ...newMenu, value: e.target.value })}
            />
            <Button
              onClick={async () => {
                if (!newMenu.name.trim() || !newMenu.value.trim()) {
                  toast.error('请填写菜单名称和路径');
                  return;
                }
                const next = [
                  ...menus,
                  { id: menus.length, name: newMenu.name.trim(), value: newMenu.value.trim(), level: 0 },
                ];
                await saveMenus(next, '菜单项已添加');
                setNewMenu({ name: '', value: '' });
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              添加菜单项
            </Button>
          </Card>

          <Card className="divide-y divide-border">
            {menus.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">暂无自定义菜单</div>
            ) : (
              menus.map((m, idx) => (
                <div
                  key={`${m.name}-${m.value}-${idx}`}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-sm">{m.name}</span>
                    <span className="ml-2 font-mono text-muted-foreground">{m.value}</span>
                    {Array.isArray(m.children) && m.children.length > 0 && (
                      <Badge variant="secondary" className="ml-2 text-[10px]">
                        {m.children.length} 子项
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" disabled={idx === 0} onClick={() => moveMenu(idx, -1)}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === menus.length - 1}
                      onClick={() => moveMenu(idx, 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={async () => {
                        if (!window.confirm(`确定删除菜单项「${m.name}」？`)) return;
                        const next = menus.filter((_, i) => i !== idx);
                        await saveMenus(next, '菜单项已删除');
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
