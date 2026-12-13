import { Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button, Input, Label, Modal, NativeSelect, Switch } from '@/components/ui';
import { api } from '@/lib/api';
import { parseTagTokens } from '@/lib/utils';

export interface ArticleMetaValues {
  title: string;
  category: string;
  tags: string[];
  cover: string;
  pathname: string;
  top: number;
  hidden: boolean;
  private: boolean;
  password: string;
}

export function MetaDialog({
  open,
  onOpenChange,
  values,
  categories,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  values: ArticleMetaValues;
  categories: string[];
  onSave: (next: ArticleMetaValues) => Promise<void> | void;
}) {
  const [form, setForm] = useState<ArticleMetaValues>(values);
  const [tagsText, setTagsText] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(values);
      setTagsText((values.tags || []).join(', '));
    }
  }, [open, values]);

  const handleCoverUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadImg(file, false);
      const url = res?.data?.src || res?.data?.url;
      if (url) {
        setForm((f) => ({ ...f, cover: url }));
        toast.success('题头图已上传');
      } else {
        toast.error(res?.message || '上传失败');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      toast.error('标题不能为空');
      return;
    }
    if (form.private && !form.password.trim()) {
      toast.error('加密文章必须设置非空密码');
      return;
    }
    await onSave({
      ...form,
      title: form.title.trim(),
      tags: parseTagTokens(tagsText),
    });
    onOpenChange(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="修改文章信息"
      description="配置标题、分类、多分隔符标签、题头图、自定义路径与加密权限"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button data-testid="meta-save-btn" onClick={handleSubmit}>
            保存信息
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div>
          <Label>文章标题</Label>
          <Input
            data-testid="meta-title-input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>分类</Label>
            <NativeSelect
              data-testid="meta-category-select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {Array.from(new Set([form.category, ...categories].filter(Boolean))).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div>
            <Label>自定义路径 (pathname)</Label>
            <Input
              data-testid="meta-pathname-input"
              placeholder="例如 vanblog-v2-guide"
              value={form.pathname}
              onChange={(e) => setForm({ ...form, pathname: e.target.value })}
            />
          </div>
        </div>
        <div>
          <Label>标签（支持中英文逗号、分号、换行批量粘贴）</Label>
          <Input
            data-testid="meta-tags-input"
            placeholder="AI, VanBlog，SQLite；GEO"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
        </div>
        <div>
          <Label>题头图 (cover URL)</Label>
          <div className="flex gap-2">
            <Input
              data-testid="meta-cover-input"
              placeholder="https://... 或点击右侧上传"
              value={form.cover}
              onChange={(e) => setForm({ ...form, cover: e.target.value })}
            />
            <label className="inline-flex items-center gap-1 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted cursor-pointer shrink-0">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? '上传中' : '上传'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleCoverUpload(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <Label>置顶优先级（0 为不置顶）</Label>
            <Input
              type="number"
              min={0}
              value={form.top}
              onChange={(e) => setForm({ ...form, top: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs">隐藏文章</span>
              <Switch
                data-testid="meta-hidden-switch"
                checked={form.hidden}
                onCheckedChange={(v) => setForm({ ...form, hidden: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs">加密文章</span>
              <Switch
                data-testid="meta-private-switch"
                checked={form.private}
                onCheckedChange={(v) => setForm({ ...form, private: v })}
              />
            </div>
          </div>
        </div>
        {form.private && (
          <div>
            <Label>访问密码（加密文章必填）</Label>
            <Input
              data-testid="meta-password-input"
              type="text"
              placeholder="请输入非空访问密码"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
