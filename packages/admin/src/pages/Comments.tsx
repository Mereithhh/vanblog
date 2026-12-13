import { Check, MessageSquareReply, Pin, ShieldAlert, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Modal, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { formatDate } from '@/lib/utils';

export default function CommentsPage() {
  const { t } = useAdminLocale();
  const [status, setStatus] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, approved: 0, waiting: 0, spam: 0 });
  const [replyTarget, setReplyTarget] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [migrating, setMigrating] = useState(false);

  const load = async (s = status) => {
    const res = await api.getComments({ status: s || undefined, page: 1, pageSize: 50 });
    const data = res?.data || {};
    setItems(data.data || data.items || data.comments || []);
    if (data.stats) setStats(data.stats);
  };

  useEffect(() => {
    load(status);
  }, [status]);

  const handleUpdate = async (id: number, patch: any, msg = '操作成功') => {
    const res = await api.updateComment(id, patch);
    if (res?.statusCode === 200) {
      toast.success(msg);
      load(status);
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
      load(status);
    } else {
      toast.error(res?.message || '回复失败');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('确定删除该评论及其子回复吗？')) return;
    const res = await api.deleteComment(id);
    if (res?.statusCode === 200) {
      toast.success('评论已删除');
      load(status);
    }
  };

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const res = await api.migrateWaline();
      if (res?.statusCode === 200) {
        toast.success(`迁移完成：导入 ${res.data?.imported || 0} 条，跳过 ${res.data?.skipped || 0} 条`);
        load(status);
      } else {
        toast.error(res?.message || '迁移失败');
      }
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('comments')}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            100% 原生内置评论系统 · 审核、置顶、回复、表情反应与 Waline 无损迁移
          </p>
        </div>
        <Button size="sm" variant="outline" disabled={migrating} onClick={handleMigrate}>
          {migrating ? '迁移中…' : '从 Waline 迁移'}
        </Button>
      </div>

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
            onClick={() => setStatus(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <Card className="divide-y divide-border">
        {items.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">暂无评论</div>
        ) : (
          items.map((c) => (
            <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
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
                  <span className="text-muted-foreground">{c.url}</span>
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
                <Button size="sm" variant="outline" onClick={() => setReplyTarget(c)}>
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

      <Modal
        open={Boolean(replyTarget)}
        onOpenChange={(v) => !v && setReplyTarget(null)}
        title={`以博主身份回复 @${replyTarget?.nick || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setReplyTarget(null)}>
              取消
            </Button>
            <Button onClick={handleReply}>发送回复</Button>
          </>
        }
      >
        <Textarea
          rows={4}
          placeholder="输入回复内容（支持 Markdown）…"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
        />
      </Modal>
    </div>
  );
}
