import { Copy, Search, Sparkles, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';

export default function MediaPage() {
  const { t } = useAdminLocale();
  const [imgs, setImgs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [unusedCount, setUnusedCount] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = async (p = page) => {
    const res = await api.getImgs(p, 24, search.trim());
    setImgs(res?.data?.data || []);
    setTotal(Number(res?.data?.total || 0));
  };

  useEffect(() => {
    load(page);
  }, [page]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploading(true);
    let ok = 0;
    try {
      for (const file of Array.from(files)) {
        const res = await api.uploadImg(file, false);
        if (res?.statusCode === 200) ok++;
        else toast.error(res?.message || `${file.name} 上传失败`);
      }
      if (ok > 0) {
        toast.success(`成功上传 ${ok} 张图片`);
        load(1);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (sign: string) => {
    if (!window.confirm('确定删除该图片吗？')) return;
    const res = await api.deleteImgBySign(sign);
    if (res?.statusCode === 200) {
      toast.success('已删除');
      load(page);
    }
  };

  const handleScanUnused = async () => {
    const res = await api.scanUnusedImgs();
    const list = res?.data?.unused || res?.data || [];
    setUnusedCount(Array.isArray(list) ? list.length : 0);
    toast.success(`扫描完成：发现 ${Array.isArray(list) ? list.length : 0} 张未引用图片`);
  };

  const handleCleanupUnused = async () => {
    if (!window.confirm('确定一键清理所有未引用的孤立图片吗？')) return;
    const res = await api.cleanupUnusedImgs();
    if (res?.statusCode === 200) {
      toast.success(`已清理 ${res.data?.deleted || 0} 张孤立图片`);
      setUnusedCount(0);
      load(1);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('media')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            共 {total} 张图片 · 支持本地存储、原生 S3/R2、WebP/AVIF 压缩与孤立图清理
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleScanUnused}>
            <Sparkles className="h-3.5 w-3.5" />
            扫描孤立图 {unusedCount !== null ? `(${unusedCount})` : ''}
          </Button>
          {unusedCount !== null && unusedCount > 0 && (
            <Button size="sm" variant="destructive" onClick={handleCleanupUnused}>
              清理孤立图
            </Button>
          )}
          <label className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-90 cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? '上传中…' : '上传图片'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUpload(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      <Card className="p-3 flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="按文件名或 URL 检索…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1);
                load(1);
              }
            }}
            className="pl-8"
          />
        </div>
        <Button size="sm" variant="secondary" onClick={() => load(1)}>
          搜索
        </Button>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {imgs.map((img) => {
          const url = img.realPath || `/static/img/${img.sign}`;
          return (
            <Card key={img.sign} className="overflow-hidden group">
              <div className="aspect-square bg-muted overflow-hidden">
                <img src={url} alt={img.name || img.sign} className="h-full w-full object-cover" loading="lazy" />
              </div>
              <div className="p-2 space-y-1.5">
                <div className="truncate text-[11px] font-medium" title={img.name}>
                  {img.name || img.sign}
                </div>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-[10px]">
                    {img.size || '-'}
                  </Badge>
                  <div className="flex gap-0.5">
                    <button
                      type="button"
                      className="rounded p-1 hover:bg-muted cursor-pointer"
                      onClick={() => {
                        navigator.clipboard.writeText(url);
                        toast.success('图片链接已复制');
                      }}
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      className="rounded p-1 hover:bg-red-500/10 text-red-500 cursor-pointer"
                      onClick={() => handleDelete(img.sign)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
