import {
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, NativeSelect } from '@/components/ui';
import { Attachments } from '@/components/Attachments';
import { api } from '@/lib/api';
import { useCopyImage } from '@/lib/useCopyImage';
import { useAdminLocale } from '@/lib/i18n';

function buildPageNumbers(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export default function MediaPage() {
  const { t } = useAdminLocale();
  const copy = useCopyImage();
  const [imgs, setImgs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [unusedCount, setUnusedCount] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(
    async (p = page, ps = pageSize, kw = appliedSearch) => {
      setLoading(true);
      try {
        const res = await api.getImgs(p, ps, kw);
        const list = res?.data?.data || [];
        const nextTotal = Number(res?.data?.total || 0);
        setImgs(list);
        setTotal(nextTotal);
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, appliedSearch],
  );

  useEffect(() => {
    load(page, pageSize, appliedSearch);
  }, [page, pageSize, appliedSearch, load]);

  // Reset lightbox when page changes
  useEffect(() => {
    setPreviewIdx(null);
    setZoomed(false);
  }, [page, pageSize, appliedSearch]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (previewIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewIdx(null);
        setZoomed(false);
      } else if (e.key === 'ArrowLeft') {
        setZoomed(false);
        setPreviewIdx((idx) => (idx !== null && idx > 0 ? idx - 1 : idx));
      } else if (e.key === 'ArrowRight') {
        setZoomed(false);
        setPreviewIdx((idx) => (idx !== null && idx < imgs.length - 1 ? idx + 1 : idx));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewIdx, imgs.length]);

  const previewImg = useMemo(
    () => (previewIdx !== null ? imgs[previewIdx] || null : null),
    [imgs, previewIdx],
  );

  const getImgUrl = (img: any) => img?.realPath || `/static/img/${img?.sign}`;

  const goToPage = (nextPage: number) => {
    const clamped = Math.min(totalPages, Math.max(1, nextPage));
    if (clamped !== page) {
      setPage(clamped);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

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
        setPage(1);
        load(1, pageSize, appliedSearch);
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
      setPreviewIdx(null);
      setZoomed(false);
      const nextPage = imgs.length <= 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) setPage(nextPage);
      else load(nextPage, pageSize, appliedSearch);
    } else {
      toast.error(res?.message || '删除失败');
    }
  };

  const handleScanUnused = async () => {
    const res = await api.scanUnusedImgs();
    if (res?.statusCode !== 200) {
      toast.error(res?.message || '扫描失败');
      return;
    }
    const list = res?.data?.unused || res?.data || [];
    setUnusedCount(Array.isArray(list) ? list.length : 0);
    toast.success(`扫描完成：发现 ${Array.isArray(list) ? list.length : 0} 张未引用图片`);
  };

  const handleCleanupUnused = async () => {
    if (!window.confirm('确定删除所有未找到引用的图片吗？其他网站或邮件可能还在使用它们。请先备份，删除后无法撤销。')) return;
    const res = await api.cleanupUnusedImgs();
    if (res?.statusCode === 200) {
      toast.success(`已清理 ${res.data?.deleted || 0} 张未引用的图片`);
      setUnusedCount(0);
      setPage(1);
      load(1, pageSize, appliedSearch);
    } else {
      toast.error(res?.message || '清理失败');
    }
  };

  const triggerSearch = () => {
    const kw = search.trim();
    setPage(1);
    if (kw === appliedSearch) {
      load(1, pageSize, kw);
    } else {
      setAppliedSearch(kw);
    }
  };

  const pageNumbers = useMemo(() => buildPageNumbers(page, totalPages), [page, totalPages]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('media')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            共 {total} 张图片（第 {page} / {totalPages} 页）。点开图片可以放大、复制图片或复制链接。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleScanUnused}>
            <Sparkles className="h-3.5 w-3.5" />
            查找未引用的图片 {unusedCount !== null ? `(${unusedCount})` : ''}
          </Button>
          {unusedCount !== null && unusedCount > 0 && (
            <Button size="sm" variant="destructive" onClick={handleCleanupUnused}>
              删除未引用的图片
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

      <Attachments />
      <Card className="p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="按文件名或 URL 检索…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') triggerSearch();
              }}
              className="pl-8"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={triggerSearch}>
            搜索
          </Button>
          {appliedSearch && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setPage(1);
              }}
            >
              重置
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>每页</span>
          <NativeSelect
            className="w-20 h-8 text-xs"
            value={String(pageSize)}
            onChange={(e) => {
              setPageSize(Number(e.target.value) || 24);
              setPage(1);
            }}
          >
            <option value="24">24 张</option>
            <option value="48">48 张</option>
            <option value="96">96 张</option>
          </NativeSelect>
        </div>
      </Card>

      {imgs.length === 0 && !loading ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          {appliedSearch ? `未找到匹配「${appliedSearch}」的图片` : '暂无图片'}
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {imgs.map((img, idx) => {
            const url = getImgUrl(img);
            return (
              <Card key={img.sign} className="overflow-hidden group">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewIdx(idx);
                    setZoomed(false);
                  }}
                  title="点击放大预览"
                  className="relative block w-full aspect-square bg-muted overflow-hidden cursor-zoom-in text-left"
                >
                  <img
                    src={url}
                    alt={img.name || img.sign}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/25 transition-colors">
                    <ZoomIn className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                  </span>
                </button>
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
                        title={t('copy_image')}
                        aria-label={t('copy_image')}
                        className="rounded p-1 hover:bg-muted cursor-pointer"
                        onClick={() => copy('image', url)}
                      >
                        <ImageIcon className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title={t('copy_link')}
                        className="rounded p-1 hover:bg-muted cursor-pointer"
                        onClick={() => copy('link', url)}
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="删除图片"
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
      )}

      {/* Pagination Bar */}
      {total > pageSize && (
        <Card
          data-testid="media-pagination"
          className="p-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="text-xs text-muted-foreground">
            显示第 {(page - 1) * pageSize + 1} – {Math.min(page * pageSize, total)} 张，共 {total}{' '}
            张
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => goToPage(page - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              上一页
            </Button>
            {pageNumbers.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`e-${idx}`} className="px-2 text-xs text-muted-foreground">
                  …
                </span>
              ) : (
                <Button
                  key={item}
                  size="sm"
                  variant={item === page ? 'default' : 'outline'}
                  disabled={loading}
                  onClick={() => goToPage(item)}
                  className="min-w-8 px-2"
                >
                  {item}
                </Button>
              ),
            )}
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || loading}
              onClick={() => goToPage(page + 1)}
            >
              下一页
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>
      )}

      {/* Image Lightbox Modal */}
      {previewImg && previewIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="media-lightbox"
          className="fixed inset-0 z-50 flex flex-col bg-black/88 backdrop-blur-sm text-white"
          onClick={() => {
            setPreviewIdx(null);
            setZoomed(false);
          }}
        >
          {/* Top toolbar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 border-b border-white/10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0 flex items-center gap-2.5">
              <span className="text-xs font-mono text-white/70 shrink-0">
                {previewIdx + 1} / {imgs.length}
              </span>
              <span className="truncate text-sm font-medium">
                {previewImg.name || previewImg.sign}
              </span>
              {previewImg.size && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-white/80 shrink-0">
                  {previewImg.size}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                title={zoomed ? '适应窗口' : '放大查看'}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-white/10 px-2.5 text-xs hover:bg-white/20 cursor-pointer"
              >
                {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{zoomed ? '还原' : '放大'}</span>
              </button>
              <button
                type="button"
                onClick={() => copy('image', getImgUrl(previewImg))}
                title={t('copy_image')}
                aria-label={t('copy_image')}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-white/10 px-2.5 text-xs hover:bg-white/20 cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('copy_image')}</span>
              </button>
              <button
                type="button"
                title={t('copy_link')}
                onClick={() => copy('link', getImgUrl(previewImg))}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-white/10 px-2.5 text-xs hover:bg-white/20 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">复制链接</span>
              </button>
              <button
                type="button"
                title={t('copy_markdown')}
                onClick={() => copy('markdown', getImgUrl(previewImg), previewImg.name || 'image')}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-white/10 px-2.5 text-xs hover:bg-white/20 cursor-pointer"
              >
                <span className="font-mono text-[11px]">MD</span>
              </button>
              <a
                href={getImgUrl(previewImg)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-md bg-white/10 px-2.5 text-xs hover:bg-white/20"
                title="新窗口打开原图"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => handleDelete(previewImg.sign)}
                title="删除图片"
                className="inline-flex h-8 items-center rounded-md bg-red-500/20 px-2 text-red-300 hover:bg-red-500/35 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => {
                  setPreviewIdx(null);
                  setZoomed(false);
                }}
                className="grid h-8 w-8 place-items-center rounded-md bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Stage */}
          <div
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {previewIdx > 0 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => {
                  setZoomed(false);
                  setPreviewIdx((i) => (i !== null && i > 0 ? i - 1 : i));
                }}
                className="fixed left-3 top-1/2 -translate-y-1/2 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white hover:bg-black/80 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <img
              src={getImgUrl(previewImg)}
              alt={previewImg.name || previewImg.sign}
              onClick={() => setZoomed((z) => !z)}
              className={
                zoomed
                  ? 'max-w-none cursor-zoom-out rounded shadow-2xl'
                  : 'max-h-[78vh] max-w-[88vw] object-contain cursor-zoom-in rounded shadow-2xl'
              }
            />

            {previewIdx < imgs.length - 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={() => {
                  setZoomed(false);
                  setPreviewIdx((i) => (i !== null && i < imgs.length - 1 ? i + 1 : i));
                }}
                className="fixed right-3 top-1/2 -translate-y-1/2 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white hover:bg-black/80 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Bottom URL bar */}
          <div
            className="shrink-0 border-t border-white/10 px-4 py-2 text-center font-mono text-[11px] text-white/65 truncate"
            onClick={(e) => e.stopPropagation()}
          >
            {getImgUrl(previewImg)}
          </div>
        </div>
      )}
    </div>
  );
}
