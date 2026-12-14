import { ExternalLink, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Label, Modal, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

export function CustomPagesPage() {
  const [pages, setPages] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ name: '', path: '', type: 'file', html: '<h1>Hello</h1>' });

  const load = async () => {
    const res = await api.getCustomPages();
    setPages(Array.isArray(res?.data) ? res.data : []);
  };
  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setIsEditing(false);
    setForm({ name: '', path: '', type: 'file', html: '<h1>Hello</h1>' });
    setOpen(true);
  };

  const openEdit = (p: any) => {
    setIsEditing(true);
    setForm({
      name: p.name || '',
      path: p.path || '',
      type: p.type || 'file',
      html: p.html || '',
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const name = form.name.trim();
    const rawPath = form.path.trim();
    if (!name || !rawPath) {
      toast.error('请填写页面名称和路径');
      return;
    }
    const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const payload = { ...form, name, path: normalizedPath };
    const res = isEditing
      ? await api.updateCustomPage(payload)
      : await api.createCustomPage(payload);
    if (res?.statusCode === 200) {
      setOpen(false);
      toast.success(isEditing ? '自定义页面已更新' : '创建成功');
      load();
    } else {
      toast.error(res?.message || (isEditing ? '更新失败' : '创建失败'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">自定义页面</h1>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          新建页面
        </Button>
      </div>
      <Card className="divide-y divide-border">
        {pages.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground">暂无自定义页面</div>
        ) : (
          pages.map((p) => (
            <div key={p.path} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold text-sm">{p.name}</div>
                <div className="text-muted-foreground">/c{p.path} · {p.type}</div>
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={`/c${p.path}`}
                  target="_blank"
                  rel="noreferrer"
                  title="打开预览"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted text-muted-foreground"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Button size="sm" variant="ghost" title="编辑页面" onClick={() => openEdit(p)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    if (!window.confirm(`确定删除自定义页面「${p.name}」？`)) return;
                    const res = await api.deleteCustomPage(p.path);
                    if (res?.statusCode === 200) {
                      toast.success('已删除自定义页面');
                      load();
                    } else {
                      toast.error(res?.message || '删除失败');
                    }
                  }}
                >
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
        title={isEditing ? '编辑自定义页面' : '新建自定义页面'}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>{isEditing ? '保存修改' : '创建'}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>名称 *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>路径（以 / 开头）*</Label>
            <Input
              disabled={isEditing}
              placeholder="/projects"
              value={form.path}
              onChange={(e) => setForm({ ...form, path: e.target.value })}
            />
          </div>
          <div>
            <Label>HTML 内容</Label>
            <Textarea
              rows={8}
              className="font-mono text-xs"
              value={form.html}
              onChange={(e) => setForm({ ...form, html: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function PipelinesPage() {
  const [items, setItems] = useState<any[]>([]);
  const load = async () => {
    const res = await api.getPipelines();
    setItems(Array.isArray(res?.data) ? res.data : []);
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-tight">流水线 (Pipelines)</h1>
      <Card className="divide-y divide-border">
        {items.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground">暂无流水线</div>
        ) : (
          items.map((p) => (
            <div key={p.id} className="px-4 py-3 flex flex-wrap items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-sm">{p.name}</div>
                <div className="text-muted-foreground">触发事件：{p.eventName}</div>
              </div>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await api.triggerPipeline(p.id, {});
                    if (res?.statusCode === 200) toast.success('已触发执行');
                    else toast.error(res?.message || '触发失败');
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  运行
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    if (!window.confirm(`确定删除流水线「${p.name}」？`)) return;
                    const res = await api.deletePipeline(p.id);
                    if (res?.statusCode === 200) {
                      toast.success('已删除流水线');
                      load();
                    } else {
                      toast.error(res?.message || '删除失败');
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

export function AboutPage({ meta }: { meta?: any }) {
  return (
    <Card className="p-6 max-w-2xl space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold">
          V
        </div>
        <div>
          <h1 className="text-lg font-bold">VanBlog AI-Native Studio</h1>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="success">{meta?.version || 'v2.5.0'}</Badge>
            <span>Author: Mereith</span>
          </div>
        </div>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        AI 时代开源个人博客系统：内置对话式运营 Agent (`⌘J` · 50 原生 MCP 工具 + 自定义外部 MCP + Skills)、
        CodeMirror 6 + TipTap 双模式编辑器、全栈 SEO &amp; GEO (`llms.txt` / `.md` 协商)、单容器 SQLite、
        原生内置评论系统与 Ed25519 签名双线一键热更新。
      </p>
      <div className="flex flex-wrap gap-3 text-xs pt-2">
        <a href="https://vanblog.mereith.com" target="_blank" rel="noreferrer" className="underline">
          官方网站 &amp; 主题/插件市场
        </a>
        <a href="https://github.com/Mereithhh/vanblog" target="_blank" rel="noreferrer" className="underline">
          GitHub 仓库
        </a>
        <a href="/llms.txt" target="_blank" rel="noreferrer" className="underline">
          /llms.txt
        </a>
      </div>
    </Card>
  );
}
