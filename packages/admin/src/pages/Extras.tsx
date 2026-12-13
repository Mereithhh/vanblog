import { Play, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Label, Modal, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

export function CustomPagesPage() {
  const [pages, setPages] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', path: '', type: 'file', html: '<h1>Hello</h1>' });

  const load = async () => {
    const res = await api.getCustomPages();
    setPages(Array.isArray(res?.data) ? res.data : []);
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">自定义页面</h1>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          新建页面
        </Button>
      </div>
      <Card className="divide-y divide-border">
        {pages.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground">暂无自定义页面</div>
        ) : (
          pages.map((p) => (
            <div key={p.path} className="px-4 py-3 flex flex-wrap items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-sm">{p.name}</div>
                <div className="text-muted-foreground">/c{p.path} · {p.type}</div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await api.deleteCustomPage(p.path);
                  load();
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
              </Button>
            </div>
          ))
        )}
      </Card>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="新建自定义页面"
        footer={
          <Button
            onClick={async () => {
              await api.createCustomPage(form);
              setOpen(false);
              toast.success('创建成功');
              load();
            }}
          >
            创建
          </Button>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>名称</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>路径（以 / 开头）</Label>
            <Input value={form.path} onChange={(e) => setForm({ ...form, path: e.target.value })} />
          </div>
          <div>
            <Label>HTML 内容</Label>
            <Textarea
              rows={6}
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
                    await api.triggerPipeline(p.id, {});
                    toast.success('已触发执行');
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  运行
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await api.deletePipeline(p.id);
                    load();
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
          <h1 className="text-lg font-bold">VanBlog Studio 2.0</h1>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="success">{meta?.version || 'v2.0.0'}</Badge>
            <span>Author: Mereith</span>
          </div>
        </div>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        现代 AI 原生开源个人博客系统：Vite 6 + React 19 + Tailwind v4 全新管理台、CodeMirror 6 + TipTap
        双模式 AI 编辑器、原生 WebMCP &amp; Server MCP、全栈 SEO &amp; GEO (`llms.txt` / `.md` 协商)、单容器 SQLite
        与 100% 原生内置评论系统。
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
