import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { GithubNotes } from '@/components/GithubNotes';
import { ArchiveImport } from '@/components/ArchiveImport';
import { useStudio } from '@/lib/studio';
import { importMetadata } from '@/lib/importMetadata';
import fm from 'front-matter';
import {
  Download,
  ExternalLink,
  LayoutGrid,
  List,
  Lock,
  PenLine,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Label, Modal, NativeSelect, Switch } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { formatDate, parseTagTokens } from '@/lib/utils';

const columnHelper = createColumnHelper<any>();

export default function ArticlesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useAdminLocale();
  const { msg } = useStudio();

  const [articles, setArticles] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [loading, setLoading] = useState(false);

  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newPathname, setNewPathname] = useState('');
  const [newCover, setNewCover] = useState('');
  const [newPrivate, setNewPrivate] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [newHidden, setNewHidden] = useState(false);

  const load = async (targetPage = page) => {
    setLoading(true);
    try {
      const [artRes, catRes] = await Promise.all([
        api.getArticles({
          page: targetPage,
          pageSize: 15,
          title: search.trim() || undefined,
          category: categoryFilter || undefined,
        }),
        api.getCategories(false),
      ]);
      setArticles(artRes?.data?.articles || []);
      setTotal(Number(artRes?.data?.total || 0));
      const cats = Array.isArray(catRes?.data) ? catRes.data : [];
      setCategories(cats);
      if (!newCategory && cats.length > 0) setNewCategory(cats[0]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, categoryFilter]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setNewOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const handleToggleHidden = async (art: any, hidden: boolean) => {
    const res = await api.updateArticle(art.id, { hidden });
    if (res?.statusCode === 200) {
      setArticles((prev) => prev.map((a) => (a.id === art.id ? { ...a, hidden } : a)));
      toast.success(hidden ? '已设为隐藏' : '已取消隐藏');
    } else {
      toast.error(res?.message || '更新失败');
    }
  };

  const handleDelete = async (art: any) => {
    if (!window.confirm(`确定删除文章《${art.title}》吗？`)) return;
    const res = await api.deleteArticle(art.id);
    if (res?.statusCode === 200) {
      toast.success('文章已删除');
      const nextPage = articles.length <= 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) setPage(nextPage);
      else load(nextPage);
    } else {
      toast.error(res?.message || '删除失败');
    }
  };

  const handleCreate = async () => {
    if (!newTitle.trim()) {
      toast.error('请输入文章标题');
      return;
    }
    if (newPrivate && !newPassword.trim()) {
      toast.error('加密文章必须填写密码');
      return;
    }
    const res = await api.createArticle({
      title: newTitle.trim(),
      content: '',
      category: newCategory || categories[0] || '默认分类',
      tags: parseTagTokens(newTags),
      pathname: newPathname.trim() || undefined,
      cover: newCover.trim() || undefined,
      private: newPrivate,
      ...(newPrivate ? { password: newPassword.trim() } : {}),
      hidden: newHidden,
    });
    if (res?.statusCode === 200 && res?.data?.id) {
      toast.success('已创建文章');
      setNewOpen(false);
      navigate(`/editor?type=article&id=${res.data.id}`);
    } else {
      toast.error(res?.message || '创建失败');
    }
  };

  const handleImportMd = async (file?: File) => {
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed: any = fm(raw, { allowUnsafe: false });
      const attrs = parsed.attributes || {};
      const title = attrs.title || file.name.replace(/\.md$/i, '');
      const tags = Array.isArray(attrs.tags)
        ? attrs.tags.map(String)
        : parseTagTokens(String(attrs.tags || ''));
      const protect = /^(true|1)$/i.test(String(attrs.private));
      const info = importMetadata(attrs);
      const res = await api.createDraft({
        title,
        private: protect,
        hidden: /^(true|1)$/i.test(String(attrs.hidden)),
        content: parsed.body || raw,
        category: attrs.category || attrs.categories || categories[0] || '默认分类',
        tags,
        cover: attrs.cover || attrs.image || '',
        ...info,
        importedCreatedAt: info.createdAt,
        importedUpdatedAt: info.updatedAt,
        series: String(attrs.series || ''),
        chapter: Number(attrs.chapter) || 0,
      });
      if (res?.statusCode === 200 && res.data?.id) {
        toast.success(
          protect
            ? msg(
                '已存为受保护草稿，发布前请设置密码',
                '已存為受保護草稿，發佈前請設定密碼',
                'Protected draft saved. Set a password before publishing.',
              )
            : msg(
                '已存为草稿，确认后再发布',
                '已存為草稿，確認後再發佈',
                'Saved as a draft. Review before publishing.',
              ),
        );
        navigate('/editor?type=draft&id=' + res.data.id + '&preview=1');
      } else throw Error();
    } catch {
      toast.error(
        msg(
          '导入失败，请检查文件格式或网络',
          '匯入失敗，請檢查檔案格式或網路',
          'Import failed. Check the file and connection.',
        ),
      );
    }
  };

  const handleExportZip = async () => {
    try {
      const blob = await api.exportMarkdownZip();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vanblog-articles-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('已导出全部文章 Markdown ZIP');
    } catch {
      toast.error('导出失败');
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor('id', {
        header: 'ID',
        cell: (info) => (
          <span className="font-mono text-xs text-muted-foreground">#{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('title', {
        header: '标题',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {row.top > 0 && <Badge variant="warning">置顶</Badge>}
                {row.private && <Lock className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                <Link
                  to={`/editor?type=article&id=${row.id}`}
                  className="font-medium text-foreground hover:underline truncate max-w-md"
                >
                  {row.title}
                </Link>
              </div>
              {row.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {row.tags.slice(0, 4).map((tg: string) => (
                    <Badge key={tg} variant="secondary" className="text-[10px]">
                      {tg}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('category', {
        header: '分类',
        cell: (info) => <Badge variant="outline">{info.getValue()}</Badge>,
      }),
      columnHelper.accessor('hidden', {
        header: '是否隐藏',
        cell: (info) => (
          <Switch
            checked={Boolean(info.getValue())}
            onCheckedChange={(v) => handleToggleHidden(info.row.original, v)}
          />
        ),
      }),
      columnHelper.accessor('viewer', {
        header: '阅读',
        cell: (info) => <span className="tabular-nums text-xs">{info.getValue() || 0}</span>,
      }),
      columnHelper.accessor('updatedAt', {
        header: '更新时间',
        cell: (info) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatDate(info.getValue(), false)}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: '操作',
        cell: (info) => {
          const row = info.row.original;
          const slug = row.pathname || row.id;
          return (
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate(`/editor?type=article&id=${row.id}`)}
              >
                <PenLine className="h-3.5 w-3.5" />
              </Button>
              <a
                href={`/post/${encodeURIComponent(slug)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted text-muted-foreground"
                title="查看前台"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Button size="sm" variant="ghost" onClick={() => handleDelete(row)}>
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
              </Button>
            </div>
          );
        },
      }),
    ],
    [articles],
  );

  const table = useReactTable({
    data: articles,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const totalPages = Math.max(1, Math.ceil(total / 15));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('articles')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">共 {total} 篇文章</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => navigate('/editor?type=about')}>
            编辑关于
          </Button>
          <label className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            {msg('导入 MD 为草稿', '匯入 MD 為草稿', 'Import MD as draft')}
            <input
              type="file"
              accept=".md,text/markdown"
              className="hidden"
              onChange={(e) => {
                handleImportMd(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <GithubNotes categories={categories} />
          <ArchiveImport category={categories[0] || '默认分类'} />
          <Button size="sm" variant="outline" onClick={handleExportZip}>
            <Download className="h-3.5 w-3.5" />
            导出 ZIP
          </Button>
          <Button size="sm" data-testid="new-article-btn" onClick={() => setNewOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {t('quickNewArticle')}
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索标题关键词…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1);
                  load(1);
                }
              }}
              className="pl-8 h-9"
            />
          </div>
          <NativeSelect
            className="w-40"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">全部分类</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </NativeSelect>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setPage(1);
              load(1);
            }}
          >
            筛选
          </Button>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`rounded-md p-1.5 cursor-pointer ${viewMode === 'table' ? 'bg-card shadow-xs' : 'text-muted-foreground'}`}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`rounded-md p-1.5 cursor-pointer ${viewMode === 'grid' ? 'bg-card shadow-xs' : 'text-muted-foreground'}`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
        </div>
      </Card>

      {/* Table or Grid View */}
      {viewMode === 'table' ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr
                  key={hg.id}
                  className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground"
                >
                  {hg.headers.map((h) => (
                    <th key={h.id} className="px-4 py-2.5 font-medium">
                      {flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                    加载中…
                  </td>
                </tr>
              ) : articles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                    暂无文章
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {articles.map((art) => (
            <Card key={art.id} className="overflow-hidden flex flex-col">
              {art.cover && (
                <img
                  src={art.cover}
                  alt={art.title}
                  className="h-36 w-full object-cover border-b border-border"
                />
              )}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="outline">{art.category}</Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {formatDate(art.updatedAt, false)}
                    </span>
                  </div>
                  <Link
                    to={`/editor?type=article&id=${art.id}`}
                    className="font-semibold text-sm hover:underline line-clamp-2"
                  >
                    {art.title}
                  </Link>
                </div>
                <div className="flex flex-wrap gap-2 items-center justify-between pt-2 border-t border-border">
                  <span className="text-xs text-muted-foreground">{art.viewer || 0} 阅读</span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/editor?type=article&id=${art.id}`)}
                    >
                      编辑
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(art)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-xs">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            上一页
          </Button>
          <span className="text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </Button>
        </div>
      )}

      {/* New Article Modal */}
      <Modal
        open={newOpen}
        onOpenChange={setNewOpen}
        title="新建文章"
        footer={
          <>
            <Button variant="outline" onClick={() => setNewOpen(false)}>
              取消
            </Button>
            <Button data-testid="create-article-confirm-btn" onClick={handleCreate}>
              创建并进入编辑器
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>标题 *</Label>
            <Input
              data-testid="new-article-title-input"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="输入文章标题"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>分类</Label>
              <NativeSelect value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                {Array.from(new Set(['默认分类', ...categories])).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div>
              <Label>自定义路径 (pathname)</Label>
              <Input
                value={newPathname}
                onChange={(e) => setNewPathname(e.target.value)}
                placeholder="可选"
              />
            </div>
          </div>
          <div>
            <Label>标签（逗号/分号/换行分隔）</Label>
            <Input
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
              placeholder="VanBlog, AI"
            />
          </div>
          <div>
            <Label>题头图 URL（可选）</Label>
            <Input value={newCover} onChange={(e) => setNewCover(e.target.value)} />
          </div>
          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs">
              <Switch checked={newHidden} onCheckedChange={setNewHidden} /> 隐藏文章
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Switch checked={newPrivate} onCheckedChange={setNewPrivate} /> 加密文章
            </label>
          </div>
          {newPrivate && (
            <div>
              <Label>访问密码 *</Label>
              <Input value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
