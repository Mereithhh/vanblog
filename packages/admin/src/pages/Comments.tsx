import {
  Check,
  ChevronLeft,
  ChevronRight,
  MessageSquareReply,
  Pin,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Modal, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { formatDate } from '@/lib/utils';

export default function CommentsPage() {
  const { t, locale } = useAdminLocale();
  const [status, setStatus] = useState('');
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, approved: 0, waiting: 0, spam: 0 });
  const [replyTarget, setReplyTarget] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [migrating, setMigrating] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const load = async (s = status, p = page, kw = appliedKeyword) => {
    const res = await api.getComments({
      status: s || undefined,
      keyword: kw || undefined,
      page: p,
      pageSize,
    });
    const data = res?.data || {};
    const list = data.data || data.items || data.comments || [];
    setItems(list);
    setTotal(Number(data.total ?? list.length));
    if (data.stats) setStats(data.stats);
  };

  useEffect(() => {
    load(status, page, appliedKeyword);
  }, [status, page, appliedKeyword]);

  const handleUpdate = async (id: number, patch: any, msg = '操作成功') => {
    const res = await api.updateComment(id, patch);
    if (res?.statusCode === 200) {
      toast.success(msg);
      load(status, page, appliedKeyword);
    } else {
      toast.error(res?.message || '操作失败');
    }
  };

  const handleReply = async () => {
    if (!replyTarget || !replyText.trim()) return;
    const res = await api.replyComment(replyTarget.id, replyText.trim());
    if (res?.statusCode === 200) {
      toast.success('回复已发布');
      setReplyTarget(null);
      setReplyText('');
      load(status, page, appliedKeyword);
    } else {
      toast.error(res?.message || '回复失败');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('确定删除该评论及其子回复吗？')) return;
    const res = await api.deleteComment(id);
    if (res?.statusCode === 200) {
      toast.success('评论已删除');
      const nextPage = items.length <= 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) setPage(nextPage);
      else load(status, nextPage, appliedKeyword);
    } else {
      toast.error(res?.message || '删除失败');
    }
  };

  const picker = useRef<HTMLInputElement>(null);
  const tr = (zh: string, tw: string, en: string) =>
    locale === 'en' ? en : locale === 'zh-TW' ? tw : zh;
  const importFile = async (file: File) => {
    setMigrating(true);
    try {
      const dump = JSON.parse(await file.text());
      const tables = dump?.data ?? dump;
      const comments = Array.isArray(tables) ? tables : tables?.Comment;
      if (!Array.isArray(comments)) throw new SyntaxError();
      // Never upload the account table or credentials from a full Waline backup.
      const Users = Array.isArray(tables.Users)
        ? tables.Users.map((user: any) => ({
            objectId: user?.objectId,
            _id: user?._id,
            id: user?.id,
            display_name: user?.display_name,
            email: user?.email,
            url: user?.url,
          }))
        : [];
      const fields = [
        'objectId',
        '_id',
        'id',
        'nick',
        'mail',
        'link',
        'user_id',
        'url',
        'comment',
        'rawComment',
        'pid',
        'rid',
        'status',
        'sticky',
        'like',
        'insertedAt',
        'createdAt',
        'updatedAt',
        'ua',
        'ip',
      ];
      const Comment = comments.map((row) =>
        Object.fromEntries(fields.map((field) => [field, row?.[field]])),
      );
      const payload = { type: dump.type, version: dump.version, data: { Comment, Users } };
      const send = async (dryRun: boolean) => {
        const res = await api.importWaline(payload, dryRun);
        if (res.statusCode !== 200 || !res.data) throw new Error(res.message);
        return res.data;
      };
      const { ready, skipped, invalid } = await send(true);
      const summary = tr(
        `可导入 ${ready} 条，重复 ${skipped} 条，无效或找不到上级评论 ${invalid} 条。`,
        `可匯入 ${ready} 則，重複 ${skipped} 則，無效或找不到上層留言 ${invalid} 則。`,
        `${ready} ready, ${skipped} duplicates, ${invalid} invalid or missing a parent.`,
      );
      if (!ready) {
        toast.info(summary);
        return;
      }
      if (
        !window.confirm(
          summary +
            '\n' +
            tr(
              '只新增评论，不覆盖已有内容。确认导入？',
              '只新增留言，不覆蓋已有內容。確認匯入？',
              'Add comments without overwriting existing ones?',
            ),
        )
      )
        return;
      const { imported } = await send(false);
      toast.success(
        tr(
          `已导入 ${imported} 条评论`,
          `已匯入 ${imported} 則留言`,
          `Imported ${imported} comments`,
        ),
      );
      setPage(1);
      await load(status, 1, appliedKeyword);
    } catch (error) {
      toast.error(
        error instanceof SyntaxError
          ? tr(
              '请选择 Waline 导出的 JSON 文件',
              '請選擇 Waline 匯出的 JSON 檔',
              'Select a Waline JSON export',
            )
          : (error instanceof Error && error.message) ||
              tr('导入失败', '匯入失敗', 'Import failed'),
      );
    } finally {
      setMigrating(false);
    }
  };

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const res = await api.migrateWaline();
      if (res?.statusCode === 200) {
        toast.success(
          `迁移完成：导入 ${res.data?.imported || 0} 条，重复 ${res.data?.skipped || 0} 条，无效 ${res.data?.invalid || 0} 条`,
        );
        setPage(1);
        load(status, 1, appliedKeyword);
      } else {
        toast.error(res?.message || '迁移失败');
      }
    } finally {
      setMigrating(false);
    }
  };

  const triggerSearch = () => {
    const kw = keyword.trim();
    setPage(1);
    if (kw === appliedKeyword) load(status, 1, kw);
    else setAppliedKeyword(kw);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('comments')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            审核新留言、回复读者，或把重要评论置顶。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            hidden
            type="file"
            accept=".json,application/json"
            ref={picker}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void importFile(file);
            }}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={migrating}
            onClick={() => picker.current?.click()}
          >
            {tr('导入 Waline JSON', '匯入 Waline JSON', 'Import Waline JSON')}
          </Button>
          <Button size="sm" variant="outline" disabled={migrating} onClick={handleMigrate}>
            {tr('从旧 MongoDB 迁移', '從舊 MongoDB 遷移', 'Migrate from MongoDB')}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: '', label: `全部 (${stats.total})` },
            { key: 'approved', label: `已通过 (${stats.approved})` },
            { key: 'waiting', label: `待审核 (${stats.waiting})` },
            { key: 'spam', label: `垃圾 (${stats.spam})` },
          ].map((tab) => (
            <Button
              key={tab.key || 'all'}
              size="sm"
              variant={status === tab.key ? 'default' : 'outline'}
              onClick={() => {
                setStatus(tab.key);
                setPage(1);
              }}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-52">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="搜昵称、邮箱或评论内容…"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') triggerSearch();
              }}
              className="pl-8 h-8 text-xs"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={triggerSearch}>
            搜索
          </Button>
        </div>
      </div>

      <Card className="divide-y divide-border">
        {items.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">暂无评论</div>
        ) : (
          items.map((c) => (
            <div
              key={c.id}
              className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-foreground">{c.nick}</span>
                  {c.mail && <span className="text-muted-foreground">{c.mail}</span>}
                  <Badge
                    variant={
                      c.status === 'approved'
                        ? 'success'
                        : c.status === 'waiting'
                          ? 'warning'
                          : 'danger'
                    }
                  >
                    {c.status}
                  </Badge>
                  {c.sticky && <Badge variant="warning">置顶</Badge>}
                  {c.url && (
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:underline"
                    >
                      {c.url}
                    </a>
                  )}
                  <span className="text-muted-foreground">{formatDate(c.createdAt)}</span>
                </div>
                <div className="text-sm text-foreground break-words">
                  {c.rawComment || c.comment}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1 shrink-0">
                {c.status !== 'approved' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleUpdate(c.id, { status: 'approved' }, '已通过')}
                  >
                    <Check className="h-3.5 w-3.5" />
                    通过
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={c.status !== 'approved' || c.canReply === false}
                  onClick={() => setReplyTarget(c)}
                >
                  <MessageSquareReply className="h-3.5 w-3.5" />
                  回复
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    handleUpdate(c.id, { sticky: !c.sticky }, c.sticky ? '已取消置顶' : '已置顶')
                  }
                >
                  <Pin className="h-3.5 w-3.5" />
                </Button>
                {c.status !== 'spam' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleUpdate(c.id, { status: 'spam' }, '已标记垃圾')}
                  >
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)}>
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
            第 {page} / {totalPages} 页 · 共 {total} 条评论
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
        open={Boolean(replyTarget)}
        onOpenChange={(v) => !v && setReplyTarget(null)}
        title={`回复 @${replyTarget?.nick || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setReplyTarget(null)}>
              取消
            </Button>
            <Button onClick={handleReply}>发送回复</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-md bg-muted p-2.5 text-xs text-muted-foreground">
            {replyTarget?.rawComment || replyTarget?.comment}
          </div>
          <Textarea
            rows={4}
            placeholder="输入博主回复（支持 Markdown）…"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
